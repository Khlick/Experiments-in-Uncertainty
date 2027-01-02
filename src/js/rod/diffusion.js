import * as T from 'three';
import {batch} from './instances.js';

// Illustrative persistent random walks. Reflect from conservative protein
// envelopes and compartment walls. Pore transport is handled separately.
export function bath(bounds,obstacles){
  const velocities=new WeakMap();
  let seed=875;
  const noise=()=>2*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-1;
  const normal=new T.Vector3(),next=new T.Vector3();
  function blocked(p,r){
    for(const [x,y,z,a,b,c] of obstacles){
      normal.set((p.x-x)/(a+r),(p.y-y)/(b+r),(p.z-z)/(c+r));
      if(normal.lengthSq()<1){
        normal.set(normal.x/(a+r),normal.y/(b+r),normal.z/(c+r)).normalize();
        return true;
      }
    }
    return false;
  }
  return (p,dt,r=.18)=>{
    let v=velocities.get(p);
    if(!v||bounds.some(([a,b],i)=>p.getComponent(i)<a||p.getComponent(i)>b)||blocked(p,r)){
      for(let j=0;j<128;j++){
        bounds.forEach(([a,b],i)=>p.setComponent(i,a+(b-a)*(.5+.5*noise())));
        if(!blocked(p,r))break;
      }
      v=new T.Vector3(noise(),noise(),noise()).multiplyScalar(4);
      velocities.set(p,v);
    }
    if(!dt)return;
    const drag=Math.exp(-dt*4),kick=5*Math.sqrt(1-drag*drag);
    v.multiplyScalar(drag).add(next.set(noise(),noise(),noise()).multiplyScalar(kick)).clampLength(0,10);
    next.copy(p).addScaledVector(v,dt);
    bounds.forEach(([a,b],i)=>{
      if(next.getComponent(i)<a||next.getComponent(i)>b){
        v.setComponent(i,-v.getComponent(i));next.setComponent(i,p.getComponent(i));
      }
    });
    if(blocked(next,r))v.reflect(normal);
    else p.copy(next);
  };
}

export function ionBath(root,inside,outside,r){
  const sphere=new T.SphereGeometry(1,8,6);
  const mats=[0x81bbff,0xff9779].map(color=>new T.MeshBasicMaterial({color}));
  const dots=Array.from({length:64},(_,i)=>{
    const o=new T.Mesh(sphere,mats[Number(i%5===0)]);
    o.scale.setScalar(r);root.add(o);return o;
  });
  const draw=batch(root,dots,sphere,{moving:true});
  return dt=>{
    dots.forEach((o,i)=>(i<24?inside:outside)(o.position,dt,r));
    draw(false);
  };
}
