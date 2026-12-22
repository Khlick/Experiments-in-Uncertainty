// Fixed random stream keeps the same inputs and noise across the four patterns.
let seed=2026;
function uniform() {
  seed=seed*16807%2147483647;
  return seed/2147483647;
}
const observations=Array.from({length:90},()=>[
  1+8*uniform(),Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())
]);

export function responseAt(kind,x){
  const mean=kind==='Curve'?1.5+.4*(x-5)**2:kind==='Flat'?5:1.4+.7*x;
  const sd={Fan:.1+.16*x,Line:.78,Curve:.58,Flat:1.2}[kind];
  return {mean,variance:sd**2,sd};
}

export function responsePairs(kind){
  return observations.map(([x,e])=>{
    const {mean,sd}=responseAt(kind,x);
    return [x,mean+sd*e];
  });
}

// X is uniform on [1,9]. In a clipped window its centered second and
// fourth moments are r²/3 and r⁴/5, where r is half the remaining width.
export function windowModel(kind,center,width){
  const lo=Math.max(1,center-width/2),hi=Math.min(9,center+width/2);
  const mid=(lo+hi)/2,r=(hi-lo)/2;
  const model=responseAt(kind,mid);
  const vx=r*r/3;
  const mean=model.mean+(kind==='Curve' ? .4*vx:0);
  const within=model.variance+(kind==='Fan' ? .16**2*vx:0);
  const between=kind==='Curve' ? .4**2*(4*(mid-5)**2*vx+4*r**4/45):
    kind==='Flat'?0:.7**2*vx;
  return {lo,hi,mean,variance:within+between,within,between};
}

export function localSummary(pairs,lo,hi){
  const values=pairs.filter(([x])=>x>=lo&&x<=hi).map(([,y])=>y);
  const count=values.length;
  const mean=count?values.reduce((sum,v)=>sum+v,0)/count:null;
  const variance=count>1?values.reduce((sum,v)=>sum+(v-mean)**2,0)/(count-1):null;
  return {values,count,mean,variance};
}

export function dragCenter(svg,slider,convert,render){
  function move(e){
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    slider.value=convert(point.x);
    render();
  }
  svg.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary) return;
    svg.setPointerCapture(e.pointerId);
    move(e);
  };
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId)) move(e);};
}
