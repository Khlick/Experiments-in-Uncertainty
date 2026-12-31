// Pool equal forecasts before measuring how well the forecast separates risks.
export function partition(cards){
  const groups=new Map();
  let n=0,hits=0,loss=0;
  for(const {p,count,faults} of cards){
    const g=groups.get(p)??{count:0,faults:0};
    g.count+=count;
    g.faults+=faults;
    groups.set(p,g);
    n+=count;
    hits+=faults;
    loss+=faults*(1-p)**2+(count-faults)*p**2;
  }
  const base=hits/n;
  let resolution=0,reliability=0;
  for(const [p,g] of groups){
    const rate=g.faults/g.count;
    resolution+=g.count/n*(rate-base)**2;
    reliability+=g.count/n*(p-rate)**2;
  }
  return {categories:groups.size,uncertainty:base*(1-base),resolution,reliability,score:loss/n};
}
