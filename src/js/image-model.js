export const size=32;
const index=(x,y)=>(y%size)*size+x%size;
export const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export const trueSE=w=>5*w/size;

export function field(w,random=Math.random){
  const signs=Array.from({length:size**2},()=>random()<.5?-1:1);
  return signs.map((_,i)=>{
    let sum=0;
    for(let y=0;y<w;y++) for(let x=0;x<w;x++)
      sum+=signs[index(i%size+x,Math.floor(i/size)+y)];
    return 50+5*sum/w;
  });
}

export function resample(source,b,random=Math.random,origins){
  const copy=new Float64Array(size**2);
  for(let y=0;y<size;y+=b) for(let x=0;x<size;x+=b){
    const start=Math.floor(random()*source.length);
    origins?.push(start);
    const u=start%size,v=Math.floor(start/size);
    for(let j=0;j<b;j++) for(let i=0;i<b;i++)
      copy[index(x+i,y+j)]=source[index(u+i,v+j)];
  }
  return copy;
}

export function shiftedPairs(source,d,diagonal){
  const pairs=source.map((v,i)=>[v,source[index(i%size+d,Math.floor(i/size)+(diagonal?d:0))]]);
  return {pairs,gamma:mean(pairs.map(([a,b])=>(a-b)**2))/2};
}
export function modelGamma(w,d,diagonal){
  return 25*(1-Math.max(0,1-d/w)**(diagonal?2:1));
}
