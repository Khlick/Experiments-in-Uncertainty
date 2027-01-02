import * as T from 'three';
import {synthesisRatio} from './physiology.js';

const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const vec=(...v)=>new T.Vector3(...v);
const origin=id=>id==='2r2i'?vec(8,2,5):vec(-10,-2,6);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function shot(id,position){
  const u=position%1;
  const pull=reduced.matches?Number(u>=.37):smooth(u,.27,.54);
  const span=id==='2r2i'?10:14;
  return [origin(id).lerp(vec(0,0,0),pull),span+(66-span)*pull,pull];
}

// Structural snapshots stay rigid. At wide scale use schematic actors
// rather than infer atomic trajectories or dock incompatible fragments.
export function neighborhood(world,face,assets){
  const group=new T.Group();
  world.add(group);
  const sphere=new T.SphereGeometry(1,16,12);
  function part(color,x,y,z,a,b=a,c=a){
    const mesh=new T.Mesh(sphere,new T.MeshStandardMaterial({color,roughness:.55}));
    mesh.position.set(x,y,z);mesh.scale.set(a,b,c);
    group.add(mesh);
    return mesh;
  }
  // Disc RetGC dimer, facing cytoplasm. GCAP remains near cyclase.
  function place(id,x,y,z){
    const model=assets[id];
    group.add(model); model.position.set(x,y,z);return model;
  }
  const cyclase=place('q02846',6,face+2.5,0);
  const sensor=place('2r2i',8,2,5);
  const calcium=Array.from({length:3},()=>part(0xff8565,0,0,0,.31));
  const products=Array.from({length:18},()=>part(0x60f1ff,0,0,0,.25));
  // The RGS domain and its membrane tether are symbolic at this scale.
  const anchor=part(0x467caa,-15,face+1,-3,.55,3.1,.55);
  const rgs=place('2pbi',-14,3,-3);
  const phosphate=part(0xffda66,0,0,0,.35);
  // Exchanger at plasma membrane. Dots represent outward calcium transport.
  place('o60721',27.5,-10,0).rotation.z=-Math.PI/2;
  const exported=Array.from({length:3},()=>part(0xff9779,0,0,0,.29));
  let syn,hyd,feedback,off,stage,wide,flat;
  function update(step,position,f,s,inset,motion){
    const u=position%1;
    feedback=step.key==='feedback';
    flat=f.variant==='flat';
    const focus=feedback||step.key==='gtp';
    const pull=focus?shot(step.id,position)[2]:1;
    wide=focus&&pull>.64;
    group.visible=true;
    if(inset){
      inset.position.copy(origin(step.id));
      const turn=reduced.matches?0:Math.sin((smooth(u,0,.31)-.5)*Math.PI);
      inset.rotation.set(.12*turn,(feedback?Math.PI:1.35)+.38*turn,0);
      inset.visible=pull<.64;
    }

    // Equal-volume bins with reflecting ends. Diffusion cancels in the mean.
    const n=f.cGMP.length;
    syn=hyd=0;
    for(let i=0;i<n;i++){
      syn+=4.1*3.5*(flat?1:synthesisRatio(f.calcium[i]))/n;
      hyd+=(4.1+4.4*f.pde[i]*n/24)*f.cGMP[i]/n;
    }
    const local=flat?1:synthesisRatio(s.calcium);
    stage=focus?smooth(u,.54,.95):1;
    off=step.key==='gtp'?stage:step.key==='feedback'?0:1;
    const time=reduced.matches?0:motion;
    sensor.visible=!flat&&(!feedback||wide);
    sensor.rotation.z=.4*Math.min(1,local-1);
    calcium.forEach((m,i)=>{
      const leave=feedback?smooth(stage,i*.15,.68+i*.15):Math.min(1,Math.max(0,(250-s.calcium)/25));
      m.visible=sensor.visible&&leave<.98;
      m.position.set(8+i+leave*(3+i),1.2-leave*(5-i),6);
    });
    products.forEach((m,i)=>{
      const t=(time*2.4+i*.618)%1;
      m.visible=i<Math.min(18,Math.ceil(local*5))&&(!feedback||wide);
      m.position.set(6+t*(6+9*Math.sin(i*3.84)),-3-t*(1+5*Math.cos(i*2.7)),4+t*2);
      m.scale.setScalar(.26*Math.sin(Math.PI*t)**.45);
    });
    exported.forEach((m,i)=>m.position.set(20+14*((time*2+i/3)%1),-10,2));

    const encounter=Math.sin(Math.PI*off);
    rgs.position.set(-15+3*encounter,3-off,-5+5*encounter);
    anchor.position.set(rgs.position.x,face+1,rgs.position.z);
    rgs.rotation.y=.52*encounter;
    for(const m of rgs.children)m.material.emissive.setRGB(.06*encounter,.23*encounter,.38*encounter);
    for(const m of cyclase.children)m.material.emissive.setRGB(0,.29*stage*Number(feedback&&!flat),.2*stage*Number(feedback&&!flat));
    phosphate.visible=step.key==='gtp'&&stage>.04&&stage<.92;
    phosphate.position.set(-11+7*stage,-1-6*stage,8);phosphate.scale.setScalar(.54);
  }
  function overlay(camera,w,h){
    if(!wide)return '';
    const font=w<450?10:13;
    let out='<g style="font-size:'+font+'px;paint-order:stroke;stroke:#081628;stroke-width:3px">';
    function leader(label,color,point,x,y){
      const p=vec(...point).project(camera);
      if(Math.abs(p.x)>1||Math.abs(p.y)>1)return;
      const a=w*(1+p.x)/2,b=h*(1-p.y)/2;
      out+='<path d="M'+x+' '+(y+(b>y?6:-12))+' L'+a+' '+b+'" stroke="'+color+'" stroke-width="1"/><circle cx="'+a+'" cy="'+b+'" r="2" fill="'+color+'" stroke="none"/><text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle">'+label+'</text>';
    }
    const top=Math.max(53,h*.5-w*.24),bottom=Math.min(h-111,h*.5+w*.22);
    leader('RGS9 · Gβ5','#a4d5fc',rgs.position.toArray(),w*.21,top);
    leader(flat?'RetGC':'GCAP · RetGC','#89ecc9',[6,3,2],w*.62,top);
    leader('NCKX1','#ffb291',[27,-10,2],w*.88,bottom);
    leader(feedback?'cGMP':off<.5?'α-Transducin · GTP':'α-Transducin · GDP',feedback?'#81eaff':'#dabfff',feedback?[7,-2,4]:[-10-7*off,-2+4*off,6],w*.31,bottom);
    const width=Math.min(350,w-24),x=(w-width)/2,scale=(width-172)/Math.max(17,syn,hyd);
    out+='<rect x="'+x+'" y="'+(h-96)+'" width="'+width+'" height="73" rx="8" fill="#081628" stroke="#35485e" stroke-width="1"/>';
    out+='<text fill="#d6e3f5" text-anchor="middle" x="'+w/2+'" y="'+(h-80)+'">Rod average · cGMP</text>';
    for(const [label,v,c,y] of [['Synthesis',syn,'#81eaff',h-59],['Breakdown',hyd,'#ffc57d',h-38]]){
      out+='<text fill="'+c+'" x="'+(x+9)+'" y="'+y+'">'+label+'</text><rect fill="'+c+'" stroke="none" x="'+(x+85)+'" y="'+(y-8)+'" width="'+v*scale+'" height="7" rx="3"/><text fill="'+c+'" x="'+(x+width-8)+'" y="'+y+'" text-anchor="end">'+v.toFixed(2)+' µM/s</text>';
    }
    return out+'</g>';
  }
  return {update,overlay};
}
