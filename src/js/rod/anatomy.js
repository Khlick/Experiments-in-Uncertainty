import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {batch} from './instances.js';
import {stream} from './capture.js';
import {dark,gating} from './physiology.js';

// Micrometres along the rod. The base of the disc stack is y=0.
// Lateral exaggeration in the overview is applied by the viewer.
export function buildRod(){
  const root=new T.Group(),rand=stream(35);
  const surface=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.43,...extra});
  const membrane=surface(0x5fb6a9,{side:T.DoubleSide});
  const edge=surface(0xabe3ce),body=surface(0x536f92,{side:T.DoubleSide});
  const inner=surface(0x293d5c),filament=surface(0x819bbc);
  const gold=surface(0xe9b15a),purple=surface(0xa995dd);
  const ball=new T.SphereGeometry(1,30,20);
  function mesh(geometry,material){
    const o=new T.Mesh(geometry,material);
    root.add(o);
    return o;
  }
  function egg(mat,x,y,z,a,b=a,c=a){
    const o=mesh(ball,mat);
    o.position.set(x,y,z);o.scale.set(a,b,c);
    return o;
  }
  function cord(points,r,mat){
    const curve=new T.CatmullRomCurve3(points);
    return mesh(new T.TubeGeometry(curve,Math.max(16,points.length*2),r,8,false),mat);
  }
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  // Sweep a shaped profile, leaving a longitudinal window with raised lips.
  function shell(profile,mat,opening){
    const points=new T.CatmullRomCurve3(profile.map(([r,y])=>vec(r,y,0))).getPoints(156);
    const vertices=[],indices=[],lips=[[],[]],steps=56;
    points.forEach(({x:r,y},j)=>{
      const angle=opening(y);
      for(let i=0;i<=steps;i++){
        const t=angle+(2*Math.PI-2*angle)*i/steps;
        const p=vec(r*Math.sin(t),y,r*Math.cos(t));
        vertices.push(...p.toArray());
        if(i===0||i===steps)lips[Number(i===steps)].push(p);
        const k=j*(steps+1)+i;
        if(i&&j)indices.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();
    mesh(g,mat);
    for(const lip of lips)cord(lip,.026,mat===membrane?edge:filament);
  }
  shell([[.31,-.06],[.66,.04],[.705,.4],[.705,4],[.705,12],[.705,20],[.705,23.56],[.63,23.9],[.01,24]],membrane,
    y=>1.16*Math.min(1,Math.max(.02,(24-y)/1.05),Math.max(.02,(y+.12)/1.25)));
  // Group discs at low magnification to keep individual rims legible.
  function stack(n){
    const h=24/n;
    const profile=[[0,-.38],[.58,-.38],[.644,-.29],[.66,0],[.644,.29],[.58,.38],[0,.38]];
    const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,h*y)),40);
    const layers=new T.InstancedMesh(geo,surface(0xffffff),n);
    const m=new T.Matrix4();
    for(let i=0;i<n;i++){
      layers.setMatrixAt(i,m.makeTranslation(0,(i+.5)*h,0));
      layers.setColorAt(i,new T.Color(0x78b6b7));
    }
    root.add(layers);
    return layers;
  }
  const coarse=stack(80);
  let fine;
  const baseColor=new T.Color(0x67a3a8),hitColor=new T.Color(0xff9204);
  const pigment=new T.Color(2.3,.75,.03);
  const blend=new T.Color();
  // Eccentric connecting cilium, viewed through a longitudinal window.
  const cx=.47;
  const sleeve=mesh(new T.CylinderGeometry(.17,.18,1.13,40,1,true,1.32,3.64),membrane);
  sleeve.position.set(cx,-.55,0);
  for(let j=0;j<9;j++){
    const a=j*2*Math.PI/9;
    const spoke=(r,y,d=0)=>vec(cx+r*Math.cos(a+d),y,r*Math.sin(a+d));
    for(const d of [0,.2])cord([spoke(.1,-1.24,d),spoke(.1,-.5,d),spoke(.1,.16,d)],.011,edge);
    cord([spoke(.12,-1.54),spoke(.1,-1.1)],.028,gold);
    for(const y of [-.84,-.61,-.38]){
      for(const d of [-.12,.12])cord([spoke(.1,y),spoke(.135,y),spoke(.17,y,d)],.007,filament);
    }
  }
  for(let j=0;j<9;j++){
    const a=j*2*Math.PI/9,y=-1.49+.105*Math.cos(a),z=.105*Math.sin(a);
    cord([vec(-.13,y,z),vec(.21,y,z)],.026,gold);
  }
  for(const x of [.37,.43,.49])cord([vec(x,-1.52,0),vec(x-.13,-2,.01),vec(.08,-4,-.14)],.018,filament);
  shell([[.18,-24.05],[.36,-23],[1.54,-22],[2.05,-20],[1.72,-18.2],[.7,-16.7],
    [.81,-14],[.96,-10],[1.13,-8],[1.14,-4],[.96,-2],[.74,-1.25],[.57,-1.09],[.04,-1.11]],body,y=>
    y< -16.7?Math.max(.05,1.17*Math.min(1,(y+24)/2,(-16.7-y)/1.5)):1.21*Math.min(1,Math.max(.04,(y+16.7)/1.1),Math.max(.04,(-y-1)/.23)));
  // Stagger short bent mitochondria in axial bundles. Alternating folds
  // on the exposed face suggest cristae without modelling two bilayers.
  const mito=[surface(0xc17e57),surface(0xde9e68)],fold=surface(0x874638);
  for(let i=0;i<8;i++){
    const a=i*Math.PI*2/7,x=i===7?0:.66*Math.sin(a),z=i===7?0:.66*Math.cos(a);
    let top=-1.94-rand()*.5;
    while(top> -8.6){
      const length=Math.min(1.45+rand()*1.5,top+9.65),r=.201+rand()*.045;
      const path=u=>vec(x+.07*Math.sin(4*u+i),top-length*u,z+.044*Math.cos(u*5));
      const m=mito[i%2];
      cord([path(0),path(.33),path(.66),path(1)],r,m);
      for(const u of [0,1])egg(m,...path(u).toArray(),r);
      for(let j=0;j<length*5;j++){
        const p=path(j/(length*5)),side=j%2?1:-1;
        const q=egg(fold,p.x+.038*side,p.y,p.z+r*.9,r*.72,.037,.026);
        q.rotation.z=.23*side;
      }
      top-=length+2*r+.06;
    }
  }
  const cisterna=surface(0x82b9b9),ribosome=surface(0xe4d7bf);
  for(let j=0;j<6;j++){
    const y=-10.28-.23*j;
    for(let k=-2;k<=2;k++){
      const z=k*.148;
      cord([vec(-.57,y+.22,z),vec(-.25,y,z+.05),vec(.25,y+.02,z),vec(.52,y+.18,z)],.083,cisterna);
    }
    for(const side of [-1,1])egg(edge,.66*side,y+.2,rand()*.5,.06+rand()*.04);
  }
  for(let j=0;j<10;j++){
    const y=-12.1-.415*j;
    const path=u=>vec(.57*Math.cos(u),y+.13*Math.sin(2*u+j),.49*Math.sin(u));
    cord(Array.from({length:16},(_,i)=>path(i*.39+j)),.085,filament);
    for(let k=0;k<24;k++){
      const p=path(k*.25);
      egg(ribosome,p.x,p.y+.098,p.z,.036);
      egg(ribosome,rand()-.5,y-.15,rand()*.6,.029);
    }
  }
  const nucleus=surface(0x465f8d,{roughness:.28});
  egg(nucleus,0,-19.85,0,1.81,2.67,1.81);
  egg(inner,-.39,-19.74,1.49,.64,1.09,.22);
  for(let i=0;i<65;i++){
    const t=rand()*6.28,v=rand()*2-1,r=Math.sqrt(1-v*v);
    egg(filament,1.8*r*Math.cos(t),-19.85+2.66*v,1.8*r*Math.sin(t),.035+rand()*.055);
  }
  egg(body,0,-25,0,.24,1.76,.24);
  // Spherule with a recessed mouth and presynaptic ribbon.
  shell([[.02,-28.04],[.47,-28.17],[.62,-28.8],[.87,-28.75],[1.22,-27.92],
    [1.03,-27.06],[.35,-26.57],[.19,-26.34]],body,y=>.97*Math.min(1,Math.max(.1,(-26.34-y)*1.6)));
  egg(gold,0,-27.57,.06,.055,.43,.35);
  for(const side of [-1,1]){
    for(let j=0;j<8;j++)egg(edge,side*.124,-27.21-j*.098,-.2,.044);
    const x=.43*side;
    cord([vec(x*2,-29.42,0),vec(x,-28.94,0),vec(x,-28.46,0)],.092,purple);
    egg(purple,x,-28.44,0,.15,.19,.18);
    cord([vec(side*.23,-29.7,0),vec(side*.12,-28.72,0)],.085,membrane);
    egg(membrane,side*.12,-28.65,0,.105,.19,.16);
  }
  for(let i=0;i<70;i++){
    const x=rand()*1.6-.8;
    if(Math.abs(x)>.2)egg(filament,x,-27.94+rand()*.95,rand()*.9-.4,.048);
  }
  // Batch repeated static geometry without losing the shared membrane tint.
  const small=new T.SphereGeometry(1,8,6);
  const medium=new T.SphereGeometry(1,14,10);
  const granules=batch(root,root.children.filter(o=>o.geometry===ball&&
    Math.max(...o.scale.toArray())<.3),small,{closeUp:medium});
  // Tubes are static in rod coordinates. Keep one draw per material.
  const tubes=new Map();
  for(const part of root.children){
    if(!part.geometry.isTubeGeometry&&part.geometry.type!=='TubeGeometry')continue;
    if(!tubes.has(part.material))tubes.set(part.material,[]);
    tubes.get(part.material).push(part);
  }
  for(const [material,parts] of tubes){
    if(parts.length<2)continue;
    mesh(mergeGeometries(parts.map(p=>p.geometry)),material);
    root.remove(...parts);
  }
  // Integrate expected release on the trace clock so scrubbing is reversible.
  let previous,flux;
  const output=Array.from({length:12},()=>({
    vesicle:egg(edge,0,0,0,.06),
    molecules:Array.from({length:4},()=>egg(gold,0,0,0,.025))
  }));
  const ions=Array.from({length:48},()=>egg(edge,0,0,0,.041));
  const particles=batch(root,[...ions,...output.flatMap(o=>[o.vesicle,...o.molecules])],
    small,{moving:true,closeUp:medium});
  const resting=new T.Color(0x536f92),restOS=new T.Color(0x5fb6a9);
  function display(frame,trace,detail){
    granules(detail);
    if(detail&&!fine)fine=stack(720);
    if(fine)fine.visible=detail;
    coarse.visible=!detail;
    const layers=detail?fine:coarse;
    const signal=Math.min(1,(dark.voltage-frame.voltage)/4);
    body.color.copy(resting).lerp(hitColor,signal*.075);
    membrane.color.copy(restOS).lerp(hitColor,signal*.09);
    for(let i=0;i<layers.count;i++){
      const bin=Math.floor(48*i/layers.count);
      const loss=1-gating(frame.cGMP[bin])/gating(dark.cGMP);
      layers.setColorAt(i,blend.copy(baseColor).lerp(hitColor,Math.max(0,loss)*.6));
    }
    for(const {disc} of trace.captures)if(frame.time>=0){
      const i=Math.floor(disc*layers.count/720);
      layers.setColorAt(i,blend.copy(baseColor).lerp(pigment,Math.min(1,2*Math.exp(-frame.time/.38))));
    }
    layers.instanceColor.needsUpdate=true;
    ions.forEach((o,i)=>{
      const phase=((frame.time*6+i*.618)%1+1)%1;
      const g=gating(frame.cGMP[i])/gating(dark.cGMP);
      o.visible=phase<.66*g;
      o.position.set((i%2?1:-1)*(1.02-.52*phase),i*.5+.25,.16);
    });
    if(previous!==trace){
      previous=trace;
      let total=0;
      flux=new Map(trace.frames.map(f=>[f,total+=f.rate*.005]));
    }
    output.forEach(({vesicle,molecules},i)=>{
      const phase=((flux.get(frame)+i)%12)/12;
      const x=(i%2?1:-1)*(.13+.017*Math.sin(i*7)),z=.18+.16*Math.cos(i*4);
      vesicle.visible=phase<.73;
      vesicle.position.set(x,-27.2-.84*Math.min(1,phase/.69),z);
      vesicle.scale.set(.061,.061*Math.min(1,Math.max(.02,(.73-phase)/.04)),.061);
      const u=(phase-.71)/.29;
      molecules.forEach((m,j)=>{
        m.visible=u>=0;
        m.position.set(x+Math.sin(i+j*4)*.26*u,-28.07-u*(.22+j*.07),z+.16*u*Math.cos(j*4));
        m.scale.setScalar(.028*(1-u*u));
      });
    });
    particles(detail);
  }
  return {root,display};
}
