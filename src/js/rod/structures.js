import * as T from 'three';
import {gap,period,thickness,clearance} from './disc-state.js';

const folder=new URL('../../data/rod/',import.meta.url);
const cache=new Map();
async function read(file){
  const res=await fetch(new URL(file,folder));
  if(!res.ok)throw Error(file+' unavailable');
  if(file==='extra.json')return res.json();
  if(file.endsWith('.json'))return {...await res.json(),...await load('extra.json')};
  return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
export function load(file){
  if(!cache.has(file))cache.set(file,read(file).catch(e=>{cache.delete(file);throw e}));
  return cache.get(file);
}

const colors={gb:0x6492be,gc:0x49bfbc,nc:0x6197ca,
  pigment:0x50c8b4,active:0xffb744,alpha:0xc7adff,beta:0x8972da,gamma:0xf4accb,
  pdeA:0xe7975b,pdeB:0xc37948,inhibitor:0xefd79c,cngA:0x69bada,cngB:0x9de3c3,
  kinase:0xa88ae6,arrestin:0xe99798,rgs:0x8dbada,gcap:0x89d1b4
};
export const models={
  '2pbi':['RGS9 with Gβ5','Crystal · A/B','rgs gb','RGS9 fragment and Gβ5. The membrane anchor R9AP is absent. Placement by PDE6 is schematic.'],
  'q02846':['RetGC1 · predicted','Human · AlphaFold DB v6','gc','Predicted monomer, residues 52–1103. The cytoplasmic domain is reoriented at the membrane for illustration. Domain placement and GCAP binding are uncertain.'],
  'o60721':['NCKX1 · predicted','Human · AlphaFold DB v6','nc','Predicted exchanger core, residues 448–611 and 903–1099. Long loops are omitted. Orientation estimated from UniProt membrane annotations.'],
  '1f88':['Dark rhodopsin','Bovine · crystal','pigment','The retinal chromophore lies inside the seven-helix bundle. One receptor from chain A is shown. Crystallization metals are omitted.'],
  '3pxo':['Metarhodopsin II','Bovine · crystal','active','An active conformation stabilized with all-trans retinal. One receptor from the crystal dimer is shown.'],
  '1got':['Transducin · GDP','Bovine · crystal','alpha beta gamma','The α subunit holds GDP beside the βγ pair. The construct combines transducin and Gi sequences in α.'],
  '6oy9':['Rhodopsin with transducin','Bovine · cryo-EM','active alpha beta gamma','The cytoplasmic side of rhodopsin contacts nucleotide-free transducin. The α chain is a chimera. Much of its flexible helical domain was unresolved.'],
  '6mzb':['Inhibited PDE6','Bovine · cryo-EM','pdeA pdeB inhibitor inhibitor','Two inhibitory γ chains associate with the catalytic αβ core. Portions of γ and the lipidated tails are missing. Bound cGMP occupies regulatory sites.'],
  '7jsn':['PDE6 with two α-transducin subunits','Bovine · cryo-EM','pdeA pdeB inhibitor inhibitor alpha alpha','Two GTP-bound α subunits flank PDE6. The experiment used engineered α (R174C and Q200L), an antibody and vardenafil. The antibody is absent from the coordinate model. This is a trapped complex.'],
  '7rh9':['CNG · apo','Human · cryo-EM','cngA cngA cngA cngB','Three A1 subunits and one B1 form the closed channel. Compare the cytoplasmic domains with the two open structures.'],
  '7rhh':['CNG · open I','Human · cryo-EM','cngA cngA cngA cngB','Four cGMP molecules bind on the cytoplasmic side. Rotate to look through the membrane. The two open structures are alternative conformations.'],
  '7rhi':['CNG · open II','Human · cryo-EM','cngA cngA cngA cngB','A second cGMP-bound conformation from the same study. The structures do not establish a temporal order.'],
  '7mt8':['Rhodopsin with GRK1','Bovine · cryo-EM','active kinase','An engineered kinase (S5E, S488E, T489E) with sangivamycin. The map supports the overall arrangement more strongly than individual side-chain positions.'],
  '5w0p':['Rhodopsin with arrestin','Human receptor · mouse arrestin · XFEL','active arrestin','An engineered fusion traps the complex. Only receptor and arrestin regions of chain A are shown. The receptor carries N2C, E113Q, M257Y and N282C. The arrestin tail has three alanine substitutions. The crystallization partner and linker are omitted.'],
  '1fqj':['GTP hydrolysis · RGS9','Bovine and rat · crystal','alpha rgs inhibitor','The RGS domain, a fragment of PDEγ and chimeric α surround a GDP–aluminum fluoride transition-state mimic. This is a partial assembly.'],
  '2r2i':['GCAP1 with calcium','Chicken · crystal','gcap','Calcium-bound, myristoylated GCAP1 (G6S). This structure does not include guanylyl cyclase.']
};
export const names={gb:'Gβ5',gc:'RetGC1',nc:'NCKX1',pigment:'Rhodopsin',active:'Rhodopsin',alpha:'α-Transducin',beta:'β',gamma:'γ',
  pdeA:'PDE6 α',pdeB:'PDE6 β',inhibitor:'PDE6 γ',cngA:'CNGA1',cngB:'CNGB1',kinase:'GRK1',
  arrestin:'Arrestin',rgs:'RGS9',gcap:'GCAP1'};
export const swatch=key=>'#'+colors[key].toString(16);
const ligandNames={RET:'Retinal',PCG:'cGMP','35G':'cGMP',CA:'Calcium',GDP:'GDP',GTP:'GTP',ALF:'Aluminum fluoride',SGV:'Sangivamycin',VDN:'Vardenafil',MYR:'Myristate',MG:'Magnesium',ZN:'Zinc'};
const ligandColor={PCG:0x49f2ff,'35G':0x49f2ff,CA:0xff8271,RET:0xff722f,VDN:0xfb77ac};
const nm=a=>new Float32Array(a).map(x=>x/100);
function envelope(part){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(nm(part.v),3));
  geo.setIndex(part.f);geo.computeVertexNormals();
  return geo;
}
// Parallel-transport a flattened band along each resolved Cα segment.
// Do not join across chain gaps or infer secondary structure from a curve.
function ribbon(segment){
  const xyz=nm(segment),points=[];
  for(let i=0;i<xyz.length;i+=3)points.push(new T.Vector3().fromArray(xyz,i));
  const curve=new T.CatmullRomCurve3(points),n=(points.length-1)*3;
  const {normals,binormals}=curve.computeFrenetFrames(n,false);
  const pos=[],indices=[];
  for(let i=0;i<=n;i++){
    const p=curve.getPointAt(i/n);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      const v=p.clone().addScaledVector(normals[i],.132*Math.cos(a)).addScaledVector(binormals[i],.055*Math.sin(a));
      pos.push(v.x,v.y,v.z);
      const u=i*6+j,w=i*6+(j+1)%6;
      if(i)indices.push(u-6,w-6,u,u,w-6,w);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);
  geo.computeVertexNormals();return geo;
}
export function protein(data,id,style,ligands){
  const group=new T.Group(),keys=models[id][2].split(' ');
  data.parts.forEach((part,i)=>{
    const mat=new T.MeshStandardMaterial({color:colors[keys[i]],roughness:.52,side:T.DoubleSide});
    if(style==='surface')group.add(new T.Mesh(envelope(part),mat));
    else for(const seg of part.traces)if(seg.length>=6)group.add(new T.Mesh(ribbon(seg),mat));
  });
  if(ligands)for(const {id:code,atoms} of data.ligands){
    if(id==='1f88'&&code==='ZN')continue;
    const ball=new T.SphereGeometry(.155,10,8);
    const material=new T.MeshStandardMaterial({color:ligandColor[code]??0xffdf6b,roughness:.34});
    const dots=new T.InstancedMesh(ball,material,atoms.length/3),m=new T.Matrix4();
    for(let i=0;i<atoms.length;i+=3)dots.setMatrixAt(i/3,m.makeTranslation(atoms[i]/100,atoms[i+1]/100,atoms[i+2]/100));
    group.add(dots);
  }
  return group;
}

// Each row distinguishes related states or partners at a common scale.
export const labels={
  '1f88':['Rhodopsin','Dark'], '3pxo':['Rhodopsin','Active'],
  '1got':['Transducin','GDP'], '6oy9':['Rhodopsin','+ transducin'],
  '7mt8':['Rhodopsin','+ GRK1'], '5w0p':['Rhodopsin','+ arrestin'],
  '6mzb':['PDE6','Inhibited'], '7jsn':['PDE6','2 α subunits'],
  '2pbi':['RGS9','+ Gβ5'], '1fqj':['RGS9','GTPase complex'],
  '2r2i':['GCAP1','Ca²⁺ bound'], 'q02846':['RetGC1','Predicted'],
  '7rh9':['CNG','Closed'], '7rhh':['CNG','Open I'],
  '7rhi':['CNG','Open II'], 'o60721':['NCKX1','Predicted']
};
export function inspector(){
  const root=new T.Group();
  let serial=0,span=23,points=[];
  function clear(){
    root.traverse(o=>{
      o.geometry?.dispose();o.material?.dispose();
      if(o.isInstancedMesh)o.dispose();
    });
    root.clear();points=[];
  }
  function slab(x,y,z,w,h,d){
    const m=new T.MeshStandardMaterial({color:0x7eb9cc,transparent:true,opacity:.19,depthWrite:false});
    const block=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    block.position.set(x,y,z);root.add(block);
    const edge=new T.LineSegments(new T.EdgesGeometry(block.geometry),new T.LineBasicMaterial({color:0x87b9cd,transparent:true,opacity:.45}));
    edge.position.copy(block.position);root.add(edge);
  }
  async function select(id,style,ligands,membrane){
    const token=++serial;
    const context=id==='context';
    const ids=context?Object.keys(labels):[id];
    const [info,...sets]=await Promise.all([load('structures.json'),...ids.map(k=>load(k+'.bin'))]);
    if(token!==serial)return null;
    clear();
    span=context?126:29;
    const records=ids.map((k,i)=>{
      const o=protein(sets[i],k,style,ligands),record=info[k];
      const [lo,hi]=record.bounds;
      const cng=k.startsWith('7rh');
      const integral=cng||['1f88','3pxo','6oy9','7mt8','5w0p'].includes(k);
      if(context){
        const x=(i%4-1.5)*26,y=(1.5-Math.floor(i/4))*26+3;
        o.position.fromArray(lo.map((v,j)=>-(v+hi[j])/2));
        o.position.x+=x;o.position.y+=y;
        if(integral&&membrane)slab(x,o.position.y,0,15,4,10);
        points.push([k,x,y-11.3,0]);
      }else{
        // All individual views share one physical field width. Preserve the
        // membrane midplane and handedness, including the CNG cytosolic side.
        if(integral)o.position.set(0,2,0);
        else if(!['6mzb','7jsn'].includes(k))o.position.fromArray(lo.map((v,j)=>-(v+hi[j])/2));
        if(integral&&membrane)slab(0,o.position.y,0,16,4,11);
      }
      root.add(o);
      return {id:k,...record,dimensions:hi.map((v,j)=>(v-lo[j]).toFixed(1)),
        ligands:record.ligands.filter(x=>k!=='1f88'||x!=='ZN').map(x=>ligandNames[x])};
    });
    return records;
  }
  return {root,select,get span(){return span},get points(){return points}};
}
