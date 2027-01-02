import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {bindZoom,depth,limits} from './navigation.js';
import {scaleTransition} from './transition.js';
import {buildRod} from './anatomy.js';

import {photonScene} from './photon.js';
import {inspector,labels as atlasLabels} from './structures.js';
import {buildDiscs} from './discs.js';
import {buildRetina} from './retina.js';

export function viewer(container,onPick,onCapture,navigate){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.localClippingEnabled=true;

  container.prepend(renderer.domElement);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-30,30,30,-30,.1,240);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.minZoom=.6;controls.maxZoom=38;
  controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI-.12;
  controls.zoomToCursor=true;
  const {root,display}=buildRod();
  let retina;
  const structures=inspector();
  scene.add(structures.root);
  scene.add(root,new T.HemisphereLight(0xe6f6ff,0x886f81,1.18));
  function light(x,y,z,c,i){
    const l=new T.DirectionalLight(c,i);
    l.position.set(x,y,z);scene.add(l);
  }
  light(-5,6,4,0xfff4e5,2.2);
  light(2,1,-4,0x8bdafa,3);
  light(3,-4,2,0xacbfff,.8);
  const labels=container.querySelector('svg');
  const corners=[['Outer segment',13],['Connecting cilium',-.5],['Mitochondria',-6],['Nucleus',-20],['Synaptic ribbon',-27.55]];
  const presets={photon:[0,1],structures:[0,1],discs:[0,1],retina:[0,1],whole:[-2.7,1],stack:[12,5],inner:[-8.5,3.15],cilium:[-1,17],ribbon:[-28,10]};
  const layers=[['RPE',42],['Outer segments',26],['Inner segments',11],['Rod nuclei',-3],['Synapses',-10],['Horizontal',-14],['Bipolar',-20],['Amacrine',-25],['Ganglion',-37],['Vitreous ↑',-46]];
  const details=[['Connecting cilium',-.54],['Basal body',-1.28],['Centriole',-1.49],['Ellipsoid',-3],['Mitochondria',-6],['Myoid',-9.55],['Golgi complex',-10.7],['Rough ER',-13],['Ribosomes',-14.6],['Nucleus',-19]];
  let patch,index,discs,local,walk,loadingWalk,step;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let moving,guideClock=0,lost=false;
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    stopCamera();
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    lost=false;
    resize();
  });
  const poses=new Map();
  let flight,refresh;
  function stopCamera(){
    cancelAnimationFrame(moving);moving=null;
    if(flight){
      const {layer,zoom}=flight;
      flight=null;
      layer.dispose();
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
      paint();
    }
  }
  let director=true;
  controls.addEventListener('start',()=>{director=false;stopCamera()});
  function compose(){
    if(!director||!walk||!step||!['feedback','gtp'].includes(step.key))return;
    const [target,span]=walk.framing(step.id,guideClock);
    camera.position.sub(controls.target).add(target);
    controls.target.copy(target);
    camera.zoom=24/span;
    camera.updateProjectionMatrix();
  }
  async function prepareWalk(){
    if(!loadingWalk)loadingWalk=photonScene().then(result=>{
      walk=result;walk.root.visible=false;scene.add(walk.root);
    }).catch(e=>{loadingWalk=null;throw e});
    await loadingWalk;
  }
  function frameStep(animate){
    stopCamera();
    if(!walk||!step)return;
    const [end,span]=walk.framing(step.id,guideClock);
    const width=span;
    const z=(camera.top-camera.bottom)/width*Math.min(1,w/h);
    const start=performance.now(),old=controls.target.clone(),oldZ=camera.zoom;
    const delta=camera.position.clone().sub(old);
    const distance=old.distanceTo(end);
    const duration=Math.min(1150,410+distance*22+Math.abs(width-24/oldZ)*13);
    // Wide shots already contain both ends of the pan.
    const pullback=width>=34||24/oldZ>=34?0:Math.max(0,distance-6)*.68;
    function travel(now){
      const u=animate&&!reduced.matches?Math.max(0,Math.min(1,(now-start)/duration)):1;
      const blend=u*u*(3-2*u);
      controls.target.lerpVectors(old,end,blend);
      camera.position.copy(controls.target).add(delta);
      const viewSize=24/oldZ*(1-blend)+24/z*blend+pullback*Math.sin(Math.PI*blend);
      camera.zoom=24/viewSize;
      camera.updateProjectionMatrix();paint();
      moving=u<1?requestAnimationFrame(travel):null;
    }
    travel(start);
  }
  const molecular=[['Incisure',-9,24,-21],['Rhodopsin',-39,8,13],['βγ',0,0,0],['α-Transducin',0,0,0],
    ['PDE6',-19,5,10],['Disc lumen',-35,-16,13],['NCKX1',24,12,9],['CNG',26,0,5],
    ['cGMP',9,-9,6],['Plasma membrane',28,-26,12]];
  let w,h,frame,trace,mode='whole',exaggerated=true;
  function fit(){
    structures.root.visible=mode==='structures';
    if(walk)walk.root.visible=mode==='photon'&&Boolean(step);
    root.visible=mode!=='retina'&&mode!=='discs'&&!structures.root.visible&&mode!=='photon';
    if(retina)retina.root.visible=mode==='retina';
    if(discs)discs.root.visible=mode==='discs';
    const angle=mode==='whole'?Math.min(.7,w/h*.68):.12;
    root.rotation.z=-angle;
    const wide=exaggerated&&mode==='whole'?1.9:1;
    root.scale.set(wide,1,wide);
    const height=mode==='photon'?24*Math.max(1,h/w):mode==='structures'?structures.span*Math.max(.87,h/w):mode==='discs'?Math.max(99,144*h/w):retina?.root.visible?Math.max(109,119*h/w):Math.max(55*Math.cos(angle)+7,(55*Math.sin(angle)+11)*h/w);
    camera.top=height/2;camera.bottom=-height/2;
    camera.right=height*w/h/2;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    root.updateMatrixWorld();
  }
  // Right-align the legends against the actual stage caption. Give
  // magnification its own lane even on narrow screens and at max zoom.
  const caption=container.querySelector('#caption');
  function header(){
    const right=w-12-(caption.hidden?0:caption.offsetWidth+8);
    const compact=right<500;
    const channelWidth=compact?118:174;
    const channelX=right-channelWidth;
    const wrap=channelX<300;
    const secondRow=channelX<88;
    const keyX=mode==='discs'?w-234:wrap?(secondRow&&w>=318?w-314:w-188):channelX-184;
    return {compact,channelX:secondRow?w-12-channelWidth:channelX,
      channelY:secondRow?42:8,keyX,keyY:mode==='discs'?(w<340?38:10):!wrap?10:secondRow&&w<318?78:44,
      limit:mode==='discs'?(w<340?w*.24:keyX-26):(secondRow?right:wrap?channelX:keyX)-26};
  }
  function barSize(scale){
    const space=Math.min(w*.26,header().limit);
    return [10,5,2,1,.5,.2,.1,.05,.02,.01,.005].find(n=>n*scale<=space)??.005;
  }
  function particleKey(){
    const disc=mode==='discs';
    const {keyX:x,keyY:y}=header();
    const items=[[12,'cGMP',disc?'#6aefff':'#64edff'],
      [77,'Ca²⁺',disc?'#ff836f':'#ff9779'],[131,'Na⁺',disc?'#609aff':'#81bbff']];
    if(disc)items.push([181,'K⁺','#ffd65a']);
    labels.innerHTML+='<g transform="translate('+x+' '+y+')"><rect width="'+(disc?222:176)+'" height="28" rx="6" fill="#091627" opacity=".93"/>'+
      items.map(([cx,name,color])=>'<circle cx="'+cx+'" cy="14" r="4" fill="'+color+'"/><text x="'+(cx+9)+'" y="18" fill="#f9efdc" style="font-size:12px">'+name+'</text>').join('')+'</g>';
  }
  function paint(){
    if(!frame||!w||lost)return;
    if(walk?.root.visible)walk.display(step,frame,local,guideClock,camera);
    else if(discs?.root.visible)discs.display(frame,local,camera.zoom>1.6);
    else if(retina?.root.visible)retina.display(frame,patch,index);
    else if(root.visible)display(frame,trace,camera.zoom>4);
    renderer.render(scene,camera);
    if(flight)flight.layer.draw(flight.progress);
    if(labels.style.display==='none')return;
    const size=w<480?10:13;
    if(local.hit&&frame.time>=0&&(mode==='whole'||mode==='stack')){
      const center=new T.Vector3(0,(local.disc+.5)/30,0).applyMatrix4(root.matrixWorld);
      const point=center.clone().project(camera);
      const x=(1+point.x)*w/2,y=(1-point.y)*h/2;
      const radius=.72*root.scale.x*w*camera.zoom/(camera.right-camera.left);
      if(x>=0&&x<=w&&y>=0&&y<=h){
        const distance=radius+4;
        labels.innerHTML='<g fill="#ffc461" stroke="#101a2c" stroke-width="1" transform="translate('+x+' '+y+')">'+
          '<path d="M'+distance+' 0l10 -6v12Z M'+(-distance)+' 0l-10 -6v12Z"/></g>';
      }else labels.innerHTML='';
    }else labels.innerHTML='';
    if(mode==='structures'||mode==='photon'){
      const scale=w*camera.zoom/(camera.right-camera.left);
      const size=barSize(scale);
      labels.innerHTML='<path stroke="#faf1dd" stroke-width="2" d="M16 26h'+size*scale+'"/>'+
        '<text x="16" y="19" font-size="13">'+size+' nm</text>';
      if(mode==='photon'){
        if(step){
          labels.innerHTML+=walk.annotations(camera,w,h,local);
          // Keep the local pore examples visible while the camera follows
          // the receptor. The center symbol corresponds to the PDB cutaway.
          const {compact,channelX:x,channelY:y}=header();
          const icons=local.pores.map((open,i)=>{
            const gap=open?6:0;
            return '<g transform="translate('+(96+i*30)+' 16)" fill="'+(open?'#77dcc9':'#f19b9b')+'">'+
              '<rect x="-10" y="-10" width="20" height="'+(10-gap)+'" rx="2"/>'+
              '<rect x="-10" y="'+gap+'" width="20" height="'+(10-gap)+'" rx="2"/>'+
              (open?'<path d="M9 0H-8l4 -4M-8 0l4 4" fill="none" stroke="#bfeeff" stroke-width="1.7"/>':
                '<path d="M0 -6V6" stroke="#531727" stroke-width="3"/>')+'</g>';
          }).join('');
          labels.innerHTML+='<g transform="translate('+x+' '+y+')">'+
            '<rect width="'+(compact?118:174)+'" height="32" rx="6" fill="#091627" opacity=".92"/>'+
            '<text x="7" y="20" style="font-size:11px">'+(compact?'CNG':'CNG examples')+'</text>'+
            '<g transform="translate('+(compact?-55:0)+' 0)">'+icons+'</g></g>';
        }
        if(step&&!['2r2i','1fqj'].includes(step.id)){
          const partner={'6oy9':'Transducin','7mt8':'GRK1','5w0p':'Arrestin'};
          const landmarks=step.id==='7jsn'?
            [['PDE6',-8,-10],['CNG channel',25,-10],['Plasma membrane',27.5,13]]:
            [[partner[step.id],-23,-2],['PDE6',-8,-8.5]];
          if(!partner[step.id]&&step.id!=='7jsn')landmarks.length=0;
          landmarks.push(['RGS9 · Gβ5',-15,10],['RetGC1',6,12],['GCAP1',9,-7],['NCKX1',27,-15]);
          const placed=[];
          for(const [name,x,y] of landmarks){
            const p=new T.Vector3(x,y,0).project(camera);
            const u=(1+p.x)*w/2,v=(1-p.y)*h/2;
            const margin=name.length*3.5+5;
            if(u<margin||u>w-margin||v<48||v>h-36||placed.some(([a,b,r])=>Math.abs(v-b)<18&&Math.abs(u-a)<margin+r))continue;
            placed.push([u,v,margin]);
            labels.innerHTML+='<text text-anchor="middle" style="paint-order:stroke;stroke:#0d1a29;stroke-width:3px;font-size:13px" x="'+u+'" y="'+v+'">'+name+'</text>';
          }
        }
        if(step&&['7rhh','7rh9'].includes(step.id)){
          const inside=new T.Vector3(17,0,0).project(camera);
          const outside=new T.Vector3(34,0,0).project(camera);
          const a=(1+inside.x)*w/2,b=(1+outside.x)*w/2;
          if(Math.abs(b-a)>150&&Math.min(a,b)>35&&Math.max(a,b)<w-35){
            const direction=a<b?'←':'→';
            const open=local.pores[1];
            labels.innerHTML+='<g text-anchor="middle" font-size="13" style="paint-order:stroke;stroke:#091627;stroke-width:4">'+
              '<text x="'+a+'" y="'+(h-50)+'">Cytoplasm</text>'+
              '<text x="'+b+'" y="'+(h-50)+'">Outside</text>'+
              '<text x="'+((a+b)/2)+'" y="'+(h-50)+'" fill="'+(open?'#92e5d3':'#ffc27d')+'">'+(open?direction+' Open pore':'Closed pore')+'</text></g>';
          }
        }
        particleKey();return;
      }
      const used=[];
      const font=Math.min(13,Math.max(9,w/46));
      for(const [id,x,y,z] of structures.points){
        const p=new T.Vector3(x,y,z).project(camera);
        const u=(1+p.x)*w/2,v=(1-p.y)*h/2;
        const [name,state]=atlasLabels[id];
        const width=Math.max(name.length,state.length)*font*.52;
        if(u<width/2||u>w-width/2||v<36||v>h-font-6||
          used.some(([a,b,c])=>Math.abs(a-u)<(width+c)/2&&Math.abs(b-v)<font*2.2))continue;
        used.push([u,v,width]);
        labels.innerHTML+='<g data-model="'+id+'" transform="translate('+u+' '+v+')" text-anchor="middle" style="pointer-events:auto;cursor:pointer;font-size:'+font+'px;paint-order:stroke;stroke:#081424;stroke-width:3px">'+
          '<rect x="'+(-width/2)+'" y="-12" width="'+width+'" height="30" fill="transparent" stroke="none"/>'+
          '<text>'+name+'</text><text y="'+(font+1)+'" fill="'+(state==='Predicted'?'#ffcf88':'#a4e5da')+'">'+state+'</text></g>';
      }
      return;
    }
    if(mode==='discs'){
      const scale=w*camera.zoom/(camera.right-camera.left);
      const nm=barSize(scale);
      const bar=nm*scale;
      labels.innerHTML='<path stroke="#faf1dd" stroke-width="2" d="M16 24h'+bar+'"/>'+
        '<text x="16" y="17" font-size="12">'+nm+' nm</text>';
      particleKey();
      const rows=[[],[]];
      for(const [name,x,y,z] of molecular){
        const anchor=name==='βγ'?discs.pair.position:name==='α-Transducin'?discs.alpha.position:new T.Vector3(x,y,z);
        const p=anchor.clone().project(camera);
        const px=(1+p.x)*w/2,py=(1-p.y)*h/2;
        if(px>0&&px<w&&py>0&&py<h)rows[Number(x>0)].push({name:name==='Rhodopsin'&&local.active?'Active R*':name,px,py});
      }
      rows.forEach((row,right)=>{
        row.forEach(({name,px,py},i)=>{
          const y=h*(right?.19+i*.21:w<340?.19+i*.14:.12+i*.15),x=right?w-9:9;
          const end=x+(right?-1:1)*(name.length*size*.56+7);
          labels.innerHTML+='<path fill="none" stroke="#a0afc1" d="M'+px+' '+py+'L'+end+' '+y+'"/>'+
            '<circle cx="'+px+'" cy="'+py+'" r="2" fill="#fff1cd"/>'+
            '<text x="'+x+'" y="'+(y+4)+'" text-anchor="'+(right?'end':'start')+'" style="paint-order:stroke;stroke:#0c1929;stroke-width:3;font-size:'+size+'px">'+name+'</text>';
        });
      });
      return;
    }
    const annotations=mode==='retina'?layers:['whole','stack','ribbon'].includes(mode)?corners:details;
    const items=annotations.map(([name,y],i)=>{
      if(mode==='retina'&&w<480)name=['RPE','Outer','Inner','Nuclei','Synapse','Horizontal','Bipolar','Amacrine','Ganglion','Vitreous ↑'][i];
      const p=mode==='retina'?new T.Vector3(i%2?32:-32,y,9):
        new T.Vector3(['Connecting cilium','Basal body'].includes(name) ? .47 : name==='Centriole' ? .04 : 0,y,0).applyMatrix4(root.matrixWorld);
      p.project(camera);
      return {name,x:(1+p.x)*w/2,y:(1-p.y)*h/2};
    }).filter(p=>p.y>12&&p.y<h-33&&p.x>0&&p.x<w).sort((a,b)=>a.y-b.y);
    let last=-20;
    labels.innerHTML+=items.map(p=>{
      if(p.y-last<20)return '';
      last=p.y;
      const left=mode==='retina'?p.x<w/2:p.x>w*.45,anchor=left?'start':'end',side=left?1:-1;
      const margin=w<480?7:16;
      const x=left?margin:w-margin,offset=side*(p.name.length*.52*size+7);
      const start=p.x;
      if((start-x-offset)*side<8)return '';
      return '<path stroke="#8498af" d="M'+start+' '+p.y+'H'+(x+offset)+'"/>'+
        '<circle cx="'+start+'" cy="'+p.y+'" r="2.4" fill="#f6e9cf"/>'+
        '<text x="'+x+'" y="'+(p.y+4)+'" text-anchor="'+anchor+'" style="font-size:'+size+'px">'+p.name+'</text>';
    }).join('');
  }
  function focus(name,travel=false){
    stopCamera();
    const from=depth(mode),to=depth(name);
    const inward=to>from;
    let layer;
    if(frame&&!lost&&travel&&mode!==name){
      poses.set(mode,{target:controls.target.clone(),position:camera.position.clone(),
        zoom:camera.zoom,landmark:step?.id,disc:local.disc});
      if(from>=0&&to>=0&&from!==to&&!reduced.matches){
        const anchor=controls.target.clone();
        if(mode==='retina')anchor.copy(retina.centers[index]).y-=10;
        else if(from===1&&inward)anchor.set(0,(local.disc+.5)/30,0).applyMatrix4(root.matrixWorld);
        else if(mode==='discs'&&inward)anchor.set(-39,8,13);
        layer=scaleTransition(renderer,scene,camera,anchor,inward);
      }
    }
    if(name==='retina'&&!retina){retina=buildRetina();scene.add(retina.root)}
    if(name==='discs'&&!discs){discs=buildDiscs();scene.add(discs.root)}
    [controls.minZoom,controls.maxZoom]=limits(name);
    mode=name;fit();
    const [center,zoom]=presets[name];
    const y=name==='stack'&&trace?.captures.length?(local.disc+.5)/30:center;
    const target=name==='retina'?new T.Vector3():new T.Vector3(0,y,0).applyMatrix4(root.matrixWorld);
    if(name==='cilium')target.x+=.4;
    if(name==='discs')target.set(-10,0,-9);
    controls.target.copy(target);
    camera.position.copy(target).add(name==='discs'?new T.Vector3(-24,14,128):name==='retina'?new T.Vector3(18,15,111):new T.Vector3(0,10,85));
    camera.zoom=zoom;
    const memory=travel&&poses.get(name);
    const restore=memory&&(name!=='stack'||memory.disc===local.disc)
      &&(name!=='photon'||memory.landmark===step?.id);
    if(restore){
      controls.target.copy(memory.target);camera.position.copy(memory.position);
      camera.zoom=memory.zoom;
    }
    camera.updateProjectionMatrix();controls.update();
    if(mode==='photon'&&!restore)frameStep(false);
    refresh?.();
    if(!layer)return paint();
    const start=performance.now();
    flight={layer,zoom:camera.zoom,progress:0};
    function fly(now){
      const u=T.MathUtils.clamp((now-start)/820,0,1);
      const v=u*u*(3-2*u);
      flight.progress=v;
      camera.zoom=flight.zoom*(1+(inward?-.34:.52)*(1-v));
      camera.updateProjectionMatrix();
      paint();
      if(u<1)moving=requestAnimationFrame(fly);
      else stopCamera();
    }
    fly(start);
  }
  function resize(){
    w=container.clientWidth;h=container.clientHeight;
    if(!w||!h)return;
    // Keep a bounded drawing buffer on high-DPI phones and fullscreen displays.
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<600?1.5:2,Math.sqrt(2000000/(w*h))));
    renderer.setSize(w,h,false);
    labels.setAttribute('viewBox','0 0 '+w+' '+h);
    fit();paint();
  }
  resize();focus('whole');
  new ResizeObserver(resize).observe(container);
  controls.addEventListener('change',paint);
  const canvas=renderer.domElement,ray=new T.Raycaster();
  refresh=bindZoom(canvas,camera,controls,()=>mode,navigate,()=>Boolean(flight));
  container.addEventListener('keydown',e=>{
    if(lost||e.target!==container||e.ctrlKey||e.metaKey||e.altKey)return;
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    const zoom=['+','='].includes(e.key)?1:e.key==='-'?-1:0;
    if(!dx&&!dy&&!zoom&&e.key!=='Home')return;
    e.preventDefault();
    stopCamera();
    if(e.key==='Home')return focus(mode);
    if(zoom){
      camera.zoom=T.MathUtils.clamp(camera.zoom*1.18**zoom,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
    }else if(e.shiftKey){
      const shift=new T.Vector3(dx,dy,0).applyQuaternion(camera.quaternion)
        .multiplyScalar(.07*(camera.top-camera.bottom)/camera.zoom);
      controls.target.add(shift);camera.position.add(shift);
    }else{
      const offset=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      offset.theta+=dx*.14;
      offset.phi=T.MathUtils.clamp(offset.phi-dy*.14,controls.minPolarAngle,controls.maxPolarAngle);
      camera.position.setFromSpherical(offset).add(controls.target);
    }
    controls.update();refresh();paint();
  });
  let down;
  canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  canvas.addEventListener('click',e=>{
    if(flight||!controls.enabled||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
    const r=canvas.getBoundingClientRect();
    if(mode==='whole'||mode==='stack'){
      if(e.detail!==2)return;
      // Pick along the projected disc diameter, even in an oblique view.
      let best=Infinity,which;
      trace.captures.forEach(({disc},i)=>{
        const center=new T.Vector3(0,(disc+.5)/30,0).applyMatrix4(root.matrixWorld);
        const normal=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion);
        const lateral=new T.Vector3(0,1,0).applyQuaternion(root.quaternion).cross(normal).normalize();
        const a=center.clone().addScaledVector(lateral,.71*root.scale.x).project(camera);
        const b=center.clone().addScaledVector(lateral,-.71*root.scale.x).project(camera);
        const dx=(b.x-a.x)*w/2,dy=(a.y-b.y)*h/2;
        const x=e.clientX-r.left-(1+a.x)*w/2,y=e.clientY-r.top-(1-a.y)*h/2;
        const u=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
        const distance=Math.hypot(x-u*dx,y-u*dy);
        if(distance<best){best=distance;which=i}
      });
      if(best<16)onCapture(which);
      return;
    }
    if(mode==='discs'&&e.detail===2&&local.hit){
      const site=new T.Vector3(-39,8,13).project(camera);
      if(Math.hypot((1+site.x)*w/2-e.clientX+r.left,(1-site.y)*h/2-e.clientY+r.top)<26)
        navigate('photon');
      return;
    }
    if(mode!=='retina')return;
    ray.setFromCamera({x:2*(e.clientX-r.left)/w-1,y:1-2*(e.clientY-r.top)/h},camera);
    const hit=ray.intersectObjects(retina.targets,false)[0];
    if(hit)onPick(hit.instanceId,e.detail===2);
  });
  async function inspect(...args){
    const results=await structures.select(...args);
    if(results&&mode==='structures'){fit();paint()}
    return results;
  }
  return {focus,inspect,prepareWalk,stopCamera,proportions(real){exaggerated=!real;focus('whole')},
    drift(dt){
      if(!lost&&!moving&&mode==='discs'&&discs&&frame){
        discs.drift(dt);paint();return;
      }
      if(lost||moving||mode!=='photon'||!walk?.root.visible||!step)return;
      walk.drift(dt);
      walk.display(step,frame,local,guideClock,camera);
      renderer.render(scene,camera);
    },
    advance(clock){
      guideClock=clock;
      if(!lost&&!moving&&mode==='photon'&&walk?.root.visible){
        if(step.key==='feedback'||step.key==='gtp'){compose();return paint()}
        walk.display(step,frame,local,guideClock,camera);
        renderer.render(scene,camera);
      }
    },
    show(f,t,p,i,state,landmark,clock=0){
      guideClock=clock;
      const prior=step;
      step=landmark;
      const moved=local?.disc!==state.disc;
      local=state;
      patch=p;index=i;
      const changed=t!==trace;
      frame=f;trace=t;
      if(mode==='photon'&&walk){
        walk.root.visible=Boolean(step);
        const samePore=step?.id.startsWith('7rh')&&prior?.id.startsWith('7rh');
        if(step&&step.id!==prior?.id&&!samePore){
          director=true;
          const separate=id=>['1fqj','2r2i'].includes(id);
          const swap=prior&&(separate(prior.id)||separate(step.id));
          if(swap&&!reduced.matches)canvas.animate([{opacity:.15},{opacity:1}],{duration:330,easing:'ease-out'});
          frameStep(prior&&!swap);
        }
      }
      if(mode==='photon'&&!moving)compose();
      if((changed||moved)&&mode==='stack')focus(mode);
      else if(mode!=='photon'||!moving)paint();
    }};
}
