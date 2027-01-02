import * as T from 'three';
import {dark} from './physiology.js';
import {stream} from './capture.js';
import {columns,rows,rodCount} from './field.js';

export function buildRetina(){
  const root=new T.Group(),random=stream(71),targets=[],centers=[];
  const sphere=new T.SphereGeometry(1,10,8),tube=new T.CylinderGeometry(1,1,1,12);
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  const yAxis=vec(0,1,0),obj=new T.Object3D(),batches=new Map();
  const material=new T.MeshStandardMaterial({roughness:.6});
  function add(shape,color,p,scale,q){
    if(!batches.has(shape))batches.set(shape,[]);
    obj.position.copy(p);obj.scale.copy(scale);obj.quaternion.identity();
    if(q)obj.quaternion.copy(q);
    obj.updateMatrix();
    batches.get(shape).push([obj.matrix.clone(),new T.Color(color)]);
  }
  function oval(c,x,y,z,r,h=r,d=r){add(sphere,c,vec(x,y,z),vec(r,h,d))}
  function strand(c,p,q,r){
    const v=q.clone().sub(p);
    add(tube,c,p.clone().lerp(q,.5),vec(r,v.length(),r),new T.Quaternion().setFromUnitVectors(yAxis,v.normalize()));
  }
  function branch(c,p,length,dy,r){
    for(const side of [-1,1]){
      const mid=p.clone().add(vec(side*length*.46,dy*.35,random()-.5));
      strand(c,p,mid,r);
      for(const sign of [-1,1])strand(c,mid,mid.clone().add(vec(side*length*.54,dy*(.7+sign*.35),sign*1.4)),r*.7);
    }
  }
  const os=tube.clone(),is=sphere.clone(),nuc=sphere.clone(),cone=new T.CylinderGeometry(.3,1.14,16,16);
  const pigment=new T.CylinderGeometry(3.34,3.34,4,6);
  const resting=new T.Color(0x5db9ad),active=new T.Color(0xffc335);
  for(let i=0;i<rodCount;i++){
    const col=i%columns,row=Math.floor(i/columns);
    const x=(col-7.5)*4.25+(row%2-.5)*1.5+(random()-.5)*.44,z=10-row*4;
    const y=15+random()*1.7;
    centers.push(vec(x,y+11,z));
    add(os,resting,centers[i],vec(1.46,22,1.46));
    oval(0x8bdaca,x,y+22,z,1.45,.92);
    strand(0x95babe,vec(x,y,z),vec(x,y-2,z),.48);
    add(is,0x6487a0,vec(x,y-5.85,z),vec(1.76,5.1,1.76));
    for(const dx of [-.77,0,.77])oval(0xc99671,x+dx,y-4.6,z+1.24,.31,2.3,.39);
    const ny=2-row%3*4.3+random()*.7;
    strand(0x536e88,vec(x,y-10,z),vec(x,-10,z),.49);
    add(nuc,0x556e98,vec(x,ny,z),vec(1.96,2.63,1.91));
    oval(0x658ea0,x,-10,z,1.22,1.16);
    if((col+row)%3===0){
      const b=vec(x,-21+random()*3,z);
      oval(0x816fa5,b.x,b.y,z,1.9,3.1);
      strand(0x9683b3,vec(x,-12,z),vec(x,-31,z),.29);
      branch(0x9683b3,vec(x,-14,z),3.8,3,.23);
      branch(0x9983bc,vec(x,-30,z),4,-3,.25);
    }
    if((col+2*row)%5===1){
      oval(0x577895,x,-14,z,3.1,1.05);
      branch(0x7493ad,vec(x,-14,z),8,2,.3);
      oval(0x80678e,x,-25,z,2.1,1.9);
      branch(0xa581a5,vec(x,-26,z),6,-4,.28);
    }
    if((col+row)%5===0){
      const gx=x+1.6;
      oval(0x427c80,gx,-19,z-1,1.63,3);
      strand(0x427c80,vec(gx,6,z-1),vec(gx,-42,z-1),.49);
      oval(0x427c80,gx,-42,z-1,3,.86);
    }
    if((col+row)%4===2){
      oval(0x827996,x,-37,z,2.95,2.66);
      branch(0x9d90b9,vec(x,-35,z),8,5,.34);
      strand(0x948ead,vec(x,-39,z),vec(35,-41,z),.24);
    }
    if(i===3||i===28||i===67){
      add(cone,0xb69acb,vec(x+2.1,y+9,z-2),vec(1,1,1));
      oval(0xb69acb,x+2.1,y-4,z-2,1.96,5.7);
      oval(0x977fae,x+2.1,2,z-2,1.85,2.52);
      strand(0xb69acb,vec(x+2.1,y-9,z-2),vec(x+2.1,-10,z-2),.66);
      oval(0xb69acb,x+2.1,-9,z-2,2.04,1.2);
    }
  }
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){
    const x=(i-5.5)*5.83+j%2*2.8,z=8-j*5.1;
    add(pigment,0x63505b,vec(x,42,z),vec(1,1,1));
    oval(0x96747a,x,44,z,1.6,.68);
    for(let k=0;k<5;k++)oval(0x715664,x+k-2,39,z+2,.33,1.8);
  }
  let rods;
  for(const [shape,parts] of batches){
    const mesh=new T.InstancedMesh(shape,material,parts.length);
    parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    if(shape===os)rods=mesh;
    if([os,is,nuc].includes(shape))targets.push(mesh);
    root.add(mesh);
  }
  const bright=new T.MeshBasicMaterial({color:0xffcf59});
  const hits=new T.InstancedMesh(sphere,bright,rodCount);
  hits.frustumCulled=false;
  root.add(hits);
  const marker=new T.Group();
  for(const y of [-10,10]){
    const ring=new T.Mesh(new T.TorusGeometry(1.84,.17,8,32),new T.MeshBasicMaterial({color:0xfff4df,depthTest:false}));
    ring.rotation.x=Math.PI/2;ring.position.y=y;ring.renderOrder=4;marker.add(ring);
  }
  const light=new T.Group();
  for(let x=-30;x<=30;x+=10)light.add(new T.ArrowHelper(yAxis,vec(x,0,13),7,0xffdd88,2,1.6));
  root.add(marker,light);
  const tint=new T.Color();
  function display(f,patch,index){
    marker.position.copy(centers[index]);
    const k=Math.round((f.time+.4)*200);
    let count=0;
    for(let i=0;i<rodCount;i++){
      const loss=patch.signals[i]?.[k]??0;
      rods.setColorAt(i,tint.copy(resting).lerp(active,Math.sqrt(Math.min(1,Math.max(0,loss/dark.current)))));
      if(f.time>=0&&patch.rods[i].length){
        const p=centers[i];
        obj.position.set(p.x,p.y+8.4,p.z+1.48);
        obj.quaternion.identity();obj.scale.setScalar(.48);
        obj.updateMatrix();hits.setMatrixAt(count++,obj.matrix);
      }
    }
    hits.count=count;hits.instanceMatrix.needsUpdate=true;
    rods.instanceColor.needsUpdate=true;
    // Slow the incoming light cue for visibility. The model flash occurs at zero.
    light.visible=f.time>=-.16&&f.time<0;
    light.position.y=-48+67*(1+f.time/.16);
  }
  return {root,targets,centers,display};
}
