import {bath,ionBath} from './diffusion.js';
import {neighborhood,shot} from './neighborhood.js';
import * as T from 'three';
import {batch} from './instances.js';
import {load,protein} from './structures.js';
import {ionLocation} from './cascade.js';
import {recoveryOverlay} from './recovery.js';
import {gap} from './disc-state.js';

// One rigid frame per structure. Moving the camera and swapping reference
// states avoids interpolating atoms between unrelated constructs.
const rho=['1f88','3pxo','6oy9','7mt8','5w0p'];
const ids=[...rho,'1got','6mzb','7jsn','7rh9','7rhh','2r2i','1fqj','2pbi','q02846','o60721'];
const vec=(...xyz)=>new T.Vector3(...xyz);
const face=gap/2,cy=face+2.5;
export async function photonScene(){
  const root=new T.Group(),world=new T.Group(),models={};
  const cut=new T.Plane(vec(0,0,-1),.45);
  const sets=await Promise.all(ids.map(id=>load(id+'.bin')));
  root.add(world);
  ids.forEach((id,i)=>{
    const model=protein(sets[i],id,['1f88','3pxo','1fqj','2r2i'].includes(id)?'ribbon':'surface',true);
    models[id]=model;
    model.name=id;
    if(rho.includes(id))model.position.set(-23,cy,0);
    else if(id==='1got')model.position.set(-29,cy,0);
    else if(id.startsWith('7rh')){
      model.rotation.z=-Math.PI/2;model.position.set(25+2.5,0,0);
      // Cut the camera-facing half away to expose the pore. These materials
      // belong to the walkthrough only. The atlas retains the full surface.
      for(const part of model.children)if(!part.isInstancedMesh)part.material.clippingPlanes=[cut];
    }else if(id==='7jsn'||id==='6mzb'){
      model.rotation.x=Math.PI/3;model.position.set(-8,.46,0);
    }else{root.add(model);return}
    world.add(model);
  });
  function sheet(x,y,w,h){
    const geo=new T.BoxGeometry(w,h,16);
    const slab=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x5b99ac,transparent:true,opacity:.2,depthWrite:false}));
    const rim=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:0x76a6b9,transparent:true,opacity:.42}));
    slab.position.set(x,y,0);rim.position.copy(slab.position);
    world.add(slab,rim);
  }
  sheet(-10,cy,48,5);sheet(-10,-cy,48,5);
  const assets=Object.fromEntries(['2pbi','q02846','o60721','2r2i'].map(id=>[id,protein(sets[ids.indexOf(id)],id,'surface',false)]));
  const region=neighborhood(world,face,assets);
  const enzyme=models['7jsn'];
  const arms= enzyme.children.slice(4,6).map(mesh=>{
    mesh.geometry.computeBoundingBox();
    const center=mesh.geometry.boundingBox.getCenter(vec());
    mesh.geometry.translate(-center.x,-center.y,-center.z);
    return {mesh,center};
  });
  const smooth=T.MathUtils.smoothstep;
  const start=vec(-22,4,3).sub(enzyme.position).applyQuaternion(enzyme.quaternion.clone().invert());
  let ambient=0,idle=0,lastPosition;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');sheet(27.5,11.5,5,15);sheet(27.5,-11.5,5,15);
  const sphere=new T.SphereGeometry(1,12,8);
  function dot(color,r){
    const m=new T.Mesh(sphere,new T.MeshBasicMaterial({color}));
    m.scale.setScalar(r);world.add(m);return m;
  }
  const photon=dot(0xffd469,.27);

  const cyan=new T.MeshBasicMaterial({color:0x64edff});
  const obstacles=[[-24,6,0,7,9,6],[-29,5,0,5,6,5],[-15,3,-4,6,5,6],
    [-8,0,0,9,10,8],[6,3,0,6,11,6],[8,2,5,3,3,3],[24,0,0,8,6,6],[27,-10,0,5,5,5]];
  const diffuse=bath([[-33,24],[-6.7,6.7],[-9,9]],obstacles);
  const rim=bath([[15,24],[-17,17],[-8,8]],obstacles);
  const mix=ionBath(world,diffuse,bath([[31,44],[-18,18],[-9,9]],obstacles),.21);
  let lastClock=0;
  const chemical=Array.from({length:148},()=>{
    const o=new T.Mesh(sphere,cyan);
    world.add(o);
    return o;
  });
  // Distant particles need fewer facets than those beside an enlarged pore.
  const particles=batch(world,chemical,new T.SphereGeometry(1,7,5),{moving:true,closeUp:sphere});
  const ions=Array.from({length:9},(_,i)=>{
    const o=dot(i%4?0x81bbff:0xff9779,.21);
    // Use the same local frame as the experimental channel.
    models['7rhh'].add(o);
    return o;
  });
  // A faint centerline follows the channel frame, including after orbit.
  const path=new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>
    vec(...ionLocation(.265+.455*i/64,false,0))));
  const lumen=new T.Mesh(new T.TubeGeometry(path,64,.26,12,false),
    new T.MeshBasicMaterial({color:0x061327,transparent:true,opacity:.32,side:T.BackSide,depthWrite:false}));
  models['7rhh'].add(lumen);
  const frac=x=>x-Math.floor(x);
  const isolate=id=>id==='2r2i'||id==='1fqj';

  // Fade in the membrane context while the isolated structure stays in
  // focus. Restore the original depth settings at the end of the move.
  const materials=new Map();
  world.traverse(object=>{
    const m=object.material;
    if(m&&!materials.has(m))materials.set(m,[m.opacity,m.transparent,m.depthWrite]);
  });
  let lastFade=1;
  function reveal(amount){
    if(lastFade===amount)return;
    lastFade=amount;
    for(const [m,[opacity,transparent,depthWrite]] of materials){
      m.opacity=opacity*amount;
      m.depthWrite=amount===1&&depthWrite;
      const blend=amount<1||transparent;
      if(m.transparent!==blend){m.transparent=blend;m.needsUpdate=true}
    }
  }
  let inset,progress;
  function display(step,f,s,position,camera){
    const {id,key}=step,t=f.time;
    if(position!==lastPosition){idle=0;lastPosition=position}
    if(!reduced.matches&&['capture','exchange'].includes(key)&&Number.isInteger(position))
      position+=Math.min(.98,idle/3.4);
    const clock=position*3+ambient;
    const direction=camera.getWorldDirection(vec());
    const radial=Math.hypot(direction.y,direction.z);
    if(radial>.15)cut.normal.set(0,direction.y/radial,direction.z/radial);
    cut.constant=radial>.15 ? .42 : 10;
    for(const m of Object.values(models))m.visible=false;
    inset=isolate(id)?models[id]:null;
    progress=Math.min(1,frac(position)/.32);
    region.update(step,position,f,s,inset,clock/3);
    const pull=inset?shot(id,position)[2]:1;
    world.visible=pull>.12;
    reveal(T.MathUtils.smoothstep(pull,.12,.8));
    if(!world.visible)return;
    // Focus on one representative enzyme and channel, not the entire pool.
    // Hide pigment after shutoff rather than regenerating the dark receptor.
    if(rho.includes(id))models[id].visible=true;
    else if(!s.active&&s.hit&&t>0)models['5w0p'].visible=true;
    // Two representative, successive exchanges. End poses are the two
    // deposited 7JSN chains. Only the approach paths are illustrative.
    const u=frac(position);
    const capture=key==='capture',exchange=key==='exchange';
    const early=key==='dark'||capture;
    const leaving=key==='gtp'?smooth(u,.50,.95):['restored','reopen'].includes(key)?1:0;
    enzyme.visible=!early&&leaving<1;
    models['6mzb'].visible=!enzyme.visible;
    arms.forEach(({mesh,center},i)=>{
      const travel=exchange?smooth(u,.12+i*.35,.59+i*.36):1;
      const release=smooth(leaving,i*.25,.72+i*.25);
      mesh.visible=!early&&travel>0&&release<1;
      mesh.position.lerpVectors(start,center,travel).lerp(start,release);
      mesh.position.z+=Math.sin(Math.PI*(travel+release))*3;
      mesh.rotation.set((1-travel)*1.4,release*2,(1-travel+release)*(i?1:-1));
      mesh.scale.setScalar(Math.min(1,travel*6,(1-release)*6));
    });
    if(exchange){
      const alpha=models['6oy9'].children[1];
      alpha.material.transparent=true;
      alpha.material.opacity=1-smooth(u,.11,.25)+smooth(u,.29,.42)-smooth(u,.48,.6);
      alpha.visible=alpha.material.opacity>.01;
    }
    // Follow the middle example from the disc view, including during
    // receptor and PDE6 close-ups where the channel is off to the side.
    const closed=!s.pores[1];
    const channel=models[closed?'7rh9':'7rhh'];
    channel.visible=true;
    photon.visible=key==='dark'&&position>.05&&position<1;
    photon.position.set(-23,cy-(1-position)*12,1);
    models['1got'].visible=id==='1f88'||id==='3pxo';
    models['1got'].position.x=-29+(capture?5*smooth(u,0,.99):.35*Math.sin(clock));
    // Fade the free trimer into the trapped exchange complex.
    if(capture||key==='dark'){
      const join=capture?smooth(u,.55,.99):0;
      models['6oy9'].visible=join>0;
      for(const code of ['1got','3pxo','6oy9'])for(const m of models[code].children){
        m.material.transparent=true;
        m.material.opacity=code==='6oy9'?join:1-join;
        m.visible=true;
      }
    }else if(exchange)models['6oy9'].children.forEach((m,i)=>{if(i!==1)m.material.opacity=1});
    models['1got'].position.z=.45*Math.sin(clock*.7);
    const dt=Math.min(.06,Math.abs(clock-lastClock));
    lastClock=clock;
    mix(dt);
    chemical.forEach((o,i)=>{
      const u=frac(i*.618+clock*.46);
      const hydro=i%10===0&&s.bound>.1;
      o.visible=i/chemical.length<s.c/3.5;
      if(hydro){
        // Approach the exposed enzyme face from the cytosol and
        // disappear on contact, without crossing the protein.
        o.position.set(-5+4*(1-u),-2+2*u+3*(1-u)*Math.sin(i),9-3*u);
      }else (i%5===1?rim:diffuse)(o.position,dt);
      o.scale.setScalar(hydro ? .26*Math.sin(Math.PI*u)**.4:.16);
    });
    particles((camera.right-camera.left)/camera.zoom<32);
    ions.forEach((o,i)=>{
      if(o.parent!==channel)channel.add(o);
      const u=frac(clock*.39+i/ions.length);
      o.position.fromArray(ionLocation(u,closed,2.4*i));
      const fade=Math.min(1,u*10,(1-u)*10);
      o.scale.setScalar(.24*fade);
      o.visible=!closed||i%2===0;
    });
  }
  function framing(id,position=0){
    if(isolate(id))return shot(id,position);
    if(id==='1f88'||id==='3pxo')return [vec(-25,cy-2.5,0),20];
    // Hold one composition across receptor partners, with the effector
    // visible to the right. Then span the disc rim and plasma membrane.
    if(rho.includes(id))return [vec(-16,3,0),34];
    if(id==='7jsn')return [vec(1,0,0),66];
    return [vec(25,0,0),19];
  }
  function annotations(camera,w,h,state){
    return inset?.visible?recoveryOverlay(inset,camera,w,h,state,progress):region.overlay(camera,w,h);
  }
  return {root,display,framing,annotations,drift(dt){ambient+=dt;idle+=dt}};
}
