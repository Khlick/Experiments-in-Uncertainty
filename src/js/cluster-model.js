export function shuffle(days,random=Math.random){
  const copy=days.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

// Reproducible synthetic dates. The reconstruction has no event dates.
export function calendars(points){
  let seed=912;
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
  const die=()=>Math.floor(random()*6);
  const sorted=points.map(()=>1+die()+die()).sort((a,b)=>a-b);
  const order=points.map(([x],i)=>({i,key:x+500*(random()-.5)})).sort((a,b)=>a.key-b.key);
  const wave=[];
  order.forEach(({i},rank)=>wave[i]=sorted[rank]);
  return {wave,mixed:shuffle(wave,random)};
}

export function pairs(points,radius){
  const edges=[];
  points.forEach(([x,y],i)=>{
    for(let j=0;j<i;j++){
      const [u,v]=points[j];
      if((x-u)**2+(y-v)**2<=radius**2) edges.push(i,j);
    }
  });
  return edges;
}

export function knox(edges,days,lag){
  let k=0;
  for(let e=0;e<edges.length;e+=2)
    if(Math.abs(days[edges[e]]-days[edges[e+1]])<=lag) k++;
  return k;
}

export function expected(edges,days,lag){
  let close=0;
  for(let i=0;i<days.length;i++) for(let j=0;j<i;j++)
    if(Math.abs(days[i]-days[j])<=lag) close++;
  return edges.length*close/(days.length*(days.length-1));
}
