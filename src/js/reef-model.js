// Coralscapes category names explicitly ending in "alive".
export const liveIDs=new Set([6,17,22,25,28,31,34,36]);
export const scenes=[
  ['site30_000042_002628',688427],
  ['site6_000020_015689',1108037],
  ['site30_000004_000353',330366]
];
export function tiles(mask,width,b){
  const columns=width/b;
  const counts=new Uint32Array(mask.length/(b*b));
  for(let i=0;i<mask.length;i++)if(mask[i]){
    counts[Math.floor(i/(width*b))*columns+Math.floor((i%width)/b)]++;
  }
  return Array.from(counts,v=>v/(b*b));
}

export function mean(a){return a.reduce((s,v)=>s+v,0)/a.length;}
export function sd(a){
  const m=mean(a);
  return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1));
}

export function poisson(lambda,random=Math.random){
  const limit=Math.exp(-lambda);
  let product=1,count=0;
  while((product*=random())>limit)count++;
  return count;
}

// One vector of multiplicities per replicate, shared by every pixel.
export function exposureSE(frames,B,random=Math.random){
  const n=frames.length,size=frames[0].length;
  const avg=new Float64Array(size), m2=new Float64Array(size);
  const counts=new Uint16Array(n), copy=new Float64Array(size);
  for(let b=1;b<=B;b++){
    counts.fill(0);copy.fill(0);
    for(let j=0;j<n;j++) counts[Math.floor(random()*n)]++;
    frames.forEach((frame,i)=>{
      if(!counts[i])return;
      const w=counts[i]/n;
      for(let k=0;k<size;k++)copy[k]+=frame[k]*w;
    });
    for(let k=0;k<size;k++){
      const diff=copy[k]-avg[k];
      avg[k]+=diff/b;
      m2[k]+=diff*(copy[k]-avg[k]);
    }
  }
  return m2.map(v=>Math.sqrt(v/(B-1)));
}
