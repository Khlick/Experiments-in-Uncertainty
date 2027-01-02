import * as T from 'three';


// Cα and ligand positions in the local frames of the two deposited models (nm).
// Leaders follow the rigid structures under camera rotation and guide motion.
const calcium=[[-.82,-.12,-1.28],[1.08,.02,-1.28],[2.12,-.15,-.8]];
const pocket=[.02,.07,-.16];
const sensor=[
  ['GCAP1 · reference','#99e3c4',1,.28,[-.79,.86,-.35]],
  ['Bound Ca²⁺','#ff9786',0,.57,calcium[2]]
];
const complex=[
  ['PDE6 γ fragment','#efd79c',0,.25,[-1.31,1.93,-1.08]],
  ['α-Transducin','#d1baff',0,.61,[-.44,-2.07,-1.61]],
  ['RGS9 domain','#a4d5fc',1,.31,[-1.2,.66,2.94]],
  ['GTPase site','#ffdc76',1,.58,pocket]
];

export function recoveryOverlay(model,camera,w,h,state,progress){
  const feedback=model.name==='2r2i';
  const project=xyz=>{
    const p=model.localToWorld(new T.Vector3(...xyz)).project(camera);
    return [(1+p.x)*w/2,(1-p.y)*h/2];
  };
  const font=w<480?11:14;
  const bottom=h-56;
  let svg='<g style="paint-order:stroke;stroke:#091627;stroke-width:3px;font-size:'+font+'px">';
  for(const [label,color,right,row,point] of feedback?sensor:complex){
    const [x,y]=project(point);
    if(x<0||x>w||y<0||y>h)continue;
    const tx=right?w-10:10,ty=h*row;
    const end=tx+(right?-1:1)*(label.length*.53*font+5);
    svg+='<path stroke="'+color+'" stroke-width="1" d="M'+end+' '+ty+'L'+x+' '+y+'"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="2" fill="'+color+'" stroke="none"/>'+
      '<text x="'+tx+'" y="'+(ty+4)+'" text-anchor="'+(right?'end':'start')+'" fill="'+color+'">'+label+'</text>';
  }
  const sites=feedback?calcium:[pocket];
  sites.forEach((site,i)=>{
    const [x,y]=project(site);
    const pulse=Math.sin(Math.PI*Math.max(0,Math.min(1,progress*2-i*.33)));
    svg+='<circle cx="'+x+'" cy="'+y+'" r="'+(9+6*pulse)+'" stroke="'+(feedback?'#ff9786':'#ffdc76')+'" fill="none" stroke-width="1.6"/>';
  });
  // A schematic reading order, independent of chemical reaction times.
  const stages=feedback?
    [Math.round(state.calcium)+' nM Ca²⁺','GCAP1','Ca²⁺ bound']:
    ['RGS9','GTPase site','PDE6 γ'];
  const color=feedback?'#86efff':'#ffdc76';
  const dx=Math.min(w*.33,190);
  const cx=w/2;
  svg+='<rect x="'+(cx-dx*1.49)+'" y="'+(bottom-17)+'" width="'+(dx*2.98)+'" height="36" rx="9" fill="#091627" stroke="#35485e" stroke-width="1"/>';
  stages.forEach((label,i)=>{
    const x=cx+(i-1)*dx;
    const active=Math.round(progress*2)===i;
    svg+='<text text-anchor="middle" x="'+x+'" y="'+(bottom+4)+'" fill="'+(active?color:'#eee9de')+'">'+label+'</text>';
    if(i<2)svg+='<text text-anchor="middle" x="'+(x+dx/2)+'" y="'+(bottom+4)+'">→</text>';
  });
  svg+='<circle cx="'+(cx+dx*(progress*2-1))+'" cy="'+(bottom+13)+'" r="2.6" fill="'+color+'" stroke="none"/>';
  return svg+'</g>';
}
