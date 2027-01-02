import {bath,ionBath} from './diffusion.js';
import * as T from 'three';
import {batch} from './instances.js';
import {stream} from './capture.js';
import {dark} from './physiology.js';
import {period,gap,thickness,clearance,lossLevels} from './disc-state.js';

// A radial cutaway in nm. The viewing window cuts the near edge and the
// left side. The indented right edge is the continuous, enclosed rim.
export function buildDiscs(){
  const root=new T.Group(),random=stream(49);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.48,...extra});
  const slate=mat(0x588999),lip=mat(0x93c4cc),lumen=mat(0x233953);
  const pigment=mat(0x46b7a1),sensor=mat(0x46b7a1),gt=mat(0xc09aff,{emissive:0x37235b});
  const gate=mat(0x93d6cd),pore=mat(0x192939);
  const sphere=new T.SphereGeometry(1,16,12);
  function mesh(geometry,material,x,y,z){
    const o=new T.Mesh(geometry,material);
    o.position.set(x,y,z);root.add(o);return o;
  }
  function oval(m,x,y,z,a,b=a,c=a){
    const obj=mesh(sphere,m,x,y,z);
    obj.scale.set(a,b,c);return obj;
  }
  function block(m,x,y,z,a,b,c){
    return mesh(new T.BoxGeometry(a,b,c),m,x,y,z);
  }
  const outline=new T.Shape();
  outline.moveTo(-54,-10);outline.lineTo(-3,-10);outline.lineTo(-3,12);
  outline.lineTo(-34,12);outline.absarc(-34,21,9,-Math.PI/2,-3*Math.PI/2,true);
  outline.lineTo(-3,30);outline.lineTo(-3,44);outline.lineTo(-54,44);outline.closePath();
  const slab=new T.ExtrudeGeometry(outline,{depth:thickness-6,bevelSize:3,bevelThickness:3,bevelSegments:8});
  slab.rotateX(-Math.PI/2);
  for(const side of [-1,1]){
    const y=side*period/2;
    mesh(slab,slate,0,y-(thickness-6)/2,0);
    block(lumen,-30,y,13,48,8,.12);
    for(const sign of [-1,1])block(lip,-30,y+sign*4.25,13.1,48,.48,.2);
  }
  // The separate plasma membrane has three schematic channel apertures.
  const wall=new T.Shape();
  wall.moveTo(-44,-30);wall.lineTo(13,-30);wall.lineTo(13,30);wall.lineTo(-44,30);wall.closePath();
  const channels=[[-18,5],[0,5],[18,5]];
  for(const [y,z] of channels){
    const hole=new T.Path();hole.absarc(z,y,3.3,0,Math.PI*2,true);wall.holes.push(hole);
  }
  // Skiba et al., PMC10513726. Two exchanger copies per channel
  // on average. Flanking positions are an illustration of that ratio.
  const exchangers=channels.flatMap(([y])=>[y-6,y+6]);
  for(const y of exchangers){
    const hole=new T.Path();hole.absarc(9,y,2.45,0,Math.PI*2,true);
    wall.holes.push(hole);
  }
  const membrane=new T.ExtrudeGeometry(wall,{depth:5,bevelEnabled:false});
  membrane.rotateY(-Math.PI/2);
  mesh(membrane,slate,clearance+5,0,0);
  for(const x of [clearance,clearance+5])block(lip,x,0,13.12,.5,60,.24);
  // Head groups mark the cut bilayer edges. They are a texture, not
  // particles counted by the simulation.
  const beads=new T.InstancedMesh(sphere,lip,4*2*38+2*47);
  const bead=new T.Object3D();
  let next=0;
  function head(x,y,z){
    bead.position.set(x,y,z);bead.scale.setScalar(.54);bead.updateMatrix();
    beads.setMatrixAt(next++,bead.matrix);
  }
  for(const side of [-1,1])for(const face of [-1,1]){
    for(let j=0;j<38;j++)for(const d of [4.5,6.2])
      head(-53+j*1.25,side*period/2+face*d,13.1);
  }
  for(let j=0;j<47;j++)for(const x of [25.55,29.45])head(x,-29+j*1.25,13.1);
  root.add(beads);
  const gates=[];
  const colors=channels.map(()=>gate.clone());
  for(const [index,[y,z]] of channels.entries()){
    const tube=new T.CylinderGeometry(2.6,2.6,8,24,1,true);
    tube.rotateZ(Math.PI/2);
    mesh(tube,pore,27,y,z);
    for(let j=0;j<4;j++){
      const angle=j*Math.PI/2+.78;
      const part=oval(colors[index],26,y,z,7.4,1.92,1.92);
      gates.push({part,index,y,z,angle});
    }
  }
  // Seven bundled helices stand for a receptor. This is an intentionally
  // sparse key to the cascade, not a reconstruction of protein packing.
  const face=gap/2;
  function receptor(x,z,side,m){
    for(let j=0;j<7;j++){
      const a=2*Math.PI*j/7;
      oval(m,x+1.45*Math.cos(a),side*(face+1.95),z+1.19*Math.sin(a),.71,3.8,.65).rotation.z=.12*Math.sin(a);
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)for(let k=0;k<3;k++){
      if(side===1&&k===0&&j>0&&j<5)continue;
      receptor(-50+j*8.2+random(),7-7*k+random(),side,pigment);
    }
  }
  batch(root,root.children.filter(o=>o.material===pigment),sphere);
  receptor(-39,12.5,1,sensor);
  const ring=mesh(new T.TorusGeometry(3.3,.29,8,40),new T.MeshBasicMaterial({color:0xffc35c}),-39,7.6,12.5);
  ring.rotation.x=1.12;ring.position.y=6.5;
  // Three representative PDE6 dimers on the same cytoplasmic face.
  // Draw a succession of alpha subunits from the receptor. All movements
  // are functions of the recorded state so seeking backwards also works.
  // One visible dark heterotrimer. Keep beta and gamma together as a
  // mobile pair. The propeller and curved gamma are schematic (1GOT).
  const pair=new T.Group();
  root.add(pair);
  const beta=mat(0x8262cf),gamma=mat(0xf3a1cb);
  for(let j=0;j<7;j++){
    const a=j*2*Math.PI/7;
    const blade=oval(beta,1.31*Math.cos(a),1.31*Math.sin(a),0,1.17,.76,1.24);
    blade.rotation.z=a+.22;
    pair.add(blade);
  }
  const path=new T.CatmullRomCurve3([[-.1,-1.5,1],[-1.8,-.9,1.1],[-2.34,.8,.72],[-1.9,2.2,.4],[-1.6,3.5,.15]].map(v=>new T.Vector3(...v)));
  pair.add(new T.Mesh(new T.TubeGeometry(path,24,.49,10,false),gamma));
  const alpha=new T.Group();
  root.add(alpha);
  alpha.add(oval(gt,0,0,0,2.04,1.94,1.84),oval(gt,.94,.87,.48,1.42,1.35,1.35));
  const enzymes=[-31,-19,-7].map((x,i)=>{
    const copper=mat(0xac643d);
    for(const dx of [-2,2]){
      oval(copper,x+dx,4.7,9,1.96,2.42,2.15);
      oval(copper,x+dx,3.7,11,1.76,1.94,1.48);
      oval(copper,x+dx,6.74,8,1.13,1.18,1.29);
    }
    const sites=[-2,2].map(dx=>({dx,subunit:i===0&&dx<0?alpha:oval(gt,x,0,11,1.8,1.64,1.66)}));
    return {x,copper,sites,first:[.12,1.75,3.6][i],second:[.22,1.65,3.1][i]};
  });
  const cyan=new T.MeshBasicMaterial({color:0x6aefff});
  const clamp=x=>Math.max(0,Math.min(1,x));
  // Visible ligands sit on the cytoplasmic ends of the channels.
  const ligands=gates.map(({angle,y,z,index},i)=>({
    dot:oval(cyan,0,0,0,.86),angle,y,z,first:i%4===0?lossLevels[index]:0,threshold:((i*7)%12)/12
  }));
  const substrates=enzymes.map(()=>Array.from({length:4},()=>oval(cyan,0,0,0,.56)));
  const dots=new T.InstancedMesh(sphere,cyan,132),dummy=new T.Object3D();
  root.add(dots);dots.frustumCulled=false;
  const positions=Array.from({length:dots.count},()=>new T.Vector3());
  const obstacles=channels.map(([y,z])=>[26,y,z,10,7,7]);
  const gapWalk=bath([[-52,1],[-6,5],[-19,14]],[
    ...enzymes.map(({x})=>[x,3,10,6,6,6]),[-40,2,12,8,6,6]]);
  for(const y of exchangers)obstacles.push([27,y,9,5,3,3]);
  const rimWalk=bath([[4,23],[-32,32],[-19,15]],obstacles);
  const mix=ionBath(root,rimWalk,bath([[32,47],[-32,32],[-19,15]],obstacles),.61);
  let ambient=0,lastTime=0;
  const sodium=mat(0x609aff),calcium=mat(0xff836f);
  const potassium=mat(0xffd65a);
  const carrier=mat(0x467eae),cap=mat(0x88bcdf);
  const shells=[];
  const cargo=exchangers.map(y=>{
    // Two lobes of one carrier. No permanent conducting pore.
    for(const side of [-1,1]){
      const lobe=oval(carrier,27.5,y+side,9,4.6,1.55,2.25);
      lobe.rotation.z=.19*side;
      shells.push(lobe,oval(cap,24.6,y+side*1.35,9,1.6,1.05,1.7));
    }
    return [sodium,sodium,sodium,sodium,calcium,potassium].map(m=>oval(m,0,0,0,.56));
  });
  batch(root,shells,sphere);
  const ions=Array.from({length:36},(_,i)=>oval(i%5?sodium:calcium,0,0,0,.72));
  const particles=batch(root,[...ions,...cargo.flat(),...substrates.flat(),...ligands.map(l=>l.dot)],
    new T.SphereGeometry(1,10,7),{moving:true,closeUp:sphere});
  function display(f,s,detail){
    const t=f.time,clock=t+ambient;
    const dt=Math.min(.065,Math.abs(clock-lastTime)*4);
    lastTime=clock;
    mix(dt);
    sensor.color.set(s.active?0xffb12a:s.hit&&t>=0?0x8079a0:0x46b7a1);
    sensor.emissive.set(s.active?0xa75506:0);
    ring.visible=s.active;
    // Relative excursions only. The model stores occupancy, not individual
    // 3D trajectories or the identity of the reassociating GDP-bound alpha.
    const separated=clamp((s.single+s.double-.12)/1.7);
    const encounter=s.active?clamp(t/.012):0;
    pair.position.set(-44.6+.65*Math.sin(t*13)+1.75*encounter*(1-separated)-2.1*separated,
      4.05,10+.82*Math.cos(19*t)+1.2*separated);
    pair.rotation.y=.18*Math.sin(16*t);
    pair.rotation.z=.12*Math.sin(21*t);
    const deficit=clamp(1-s.c/dark.cGMP);
    enzymes.forEach(({x,copper,sites,first,second},i)=>{
      // Stagger recruitment across examples, including the second site.
      const recruited=[clamp((s.single+s.double-first)/1.7),clamp((s.double-second)/.85)];
      recruited[1]=Math.min(recruited[0],recruited[1]);
      const drive=.15*recruited[0]+.85*recruited[1];
      copper.emissive.setRGB(1,.29,.025).multiplyScalar(drive);
      sites.forEach(({dx,subunit},j)=>{
        const u=recruited[j];
        if(subunit===alpha){
          const start=pair.position;
          const bend=Math.sin(Math.PI*u);
          alpha.position.set((start.x+3.78)*(1-u)+(x+dx)*u,
            (start.y-.23)*(1-u)+.62*u-(s.releasing?4:2)*bend,
            start.z*(1-u)+11.7*u+1.1*bend);
          alpha.rotation.z=-.52*u;
          return;
        }
        subunit.visible=u>0;
        // On recovery the subunits disengage locally rather than flying
        // backwards into the deactivated receptor.
        const leaving=s.releasing;
        const px=x+dx;
        subunit.position.set(leaving?px:-39+(px+39)*u,
          leaving ? .62-4*(1-u) : .62+3*(1-u)-4*Math.sin(Math.PI*u),11.7);
        subunit.scale.setScalar(1.72*clamp(u*5));
      });
      substrates[i].forEach((dot,j)=>{
        const u=((clock*9+j*.25+i*.37)%1+1)%1;
        dot.visible=drive>.01;
        dot.position.set(x+Math.sin(j*3.7+1)*4*(1-u),-5.2+7.4*u,12.8);
        dot.scale.setScalar(.68*clamp((1-u)*5)*clamp(drive*3));
      });
    });
    for(const {part,index,y,z,angle} of gates){
      const r=s.pores[index]?3.07:1.65;
      part.position.set(26,y+r*Math.cos(angle),z+r*Math.sin(angle));
    }
    colors.forEach((material,i)=>material.color.set(s.pores[i]?0x65cebc:0xab809a));
    ligands.forEach(({dot,angle,y,z,first,threshold},i)=>{
      // A few illustrative binding sites exchange ligands at different
      // concentrations. This is not the Hill curve for channel opening.
      const u=first?clamp((1-s.conductance)/first):clamp((deficit*4-threshold)*4);
      const arc=Math.sin(Math.PI*u);
      dot.position.set(19.3-u*(6.2+i%4)-.65*arc,
        y+3.35*Math.cos(angle)+u*3.4*Math.sin(t*28+i)+arc*Math.cos(angle),
        z+3.35*Math.sin(angle)+u*2.4*Math.cos(t*23+i)+arc);
      dot.scale.setScalar(.91-.27*u+.15*arc);
    });
    // Magnify small local changes without modifying the numerical trace.
    const visible=positions.length*(1-deficit)**4;
    dots.count=Math.ceil(visible);
    for(let i=0;i<dots.count;i++){
      (i%2?gapWalk:rimWalk)(positions[i],dt,.5);
      dummy.position.copy(positions[i]);
      dummy.scale.setScalar(.5*clamp(visible-i));dummy.updateMatrix();dots.setMatrixAt(i,dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate=true;
    ions.forEach((o,i)=>{
      const [y,z]=channels[i%3],u=((i*.618+3*clock)%1+1)%1;
      const open=s.pores[i%3];
      o.visible=open||i%2===0;
      o.position.set(open?40-29*u:34+6*(2*u-1)**2,y+.37*Math.cos(i),z+.4*Math.sin(i));
    });
    // One schematic forward cycle. Show binding and release on
    // opposite sides with cargo hidden during the occluded interval.
    cargo.forEach((set,j)=>{
      const phase=((clock*1.7+j*.38197)%1+1)%1;
      set.forEach((o,i)=>{
        const inward=i<4;
        const u=inward?phase/.55:(phase-.55)/.45;
        o.visible=u>=0&&u<=1&&Math.abs(u-.5)>.065;
        if(!o.visible)return;
        const arm=(u<.5?1:-1)*(inward?1:-1);
        o.position.set(27.5+arm*(3.7+14*Math.abs(u-.5)),
          exchangers[j]+(inward?(i-1.5)*1.18:(i-4.5)*1.55),10.7);
        o.scale.setScalar(.55*Math.min(1,u*9,(1-u)*9));
      });
    });
    particles(detail);
  }
  return {root,display,pair,alpha,drift(dt){ambient+=dt/4}};
}
