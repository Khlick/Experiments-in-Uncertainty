// Hourly readings. The caller supplies independent standard normal draws.
export function lagSignal(model, draws) {
  let state=0;
  return draws.map((z,t)=>{
    if(model==='white') return .35*z;
    if(model==='memory'){
      state=t===0 ? .35*z:.8*state+.21*z;
      return state;
    }
    const daily=.65*Math.cos(2*Math.PI*t/24);
    return model==='daily'?daily:daily+.32*Math.cos(2*Math.PI*t/8);
  });
}

export function correlogram(values,maxLag){
  const n=values.length;
  if(!Number.isInteger(maxLag)||maxLag<0||maxLag>=n) throw new RangeError('Lag outside record');
  const mean=values.reduce((sum,v)=>sum+v,0)/n;
  const centered=values.map(v=>v-mean);
  const energy=centered.reduce((sum,v)=>sum+v*v,0);
  const constant=!energy||values.every(v=>v===values[0]);
  const correlations=Array.from({length:maxLag+1},(_,lag)=>{
    if(constant) return null;
    let sum=0;
    for(let t=0;t<n-lag;t++) sum+=centered[t]*centered[t+lag];
    return sum/energy;
  });
  return {centered,energy,correlations};
}

// Two independent routes to the same one-sided periodogram of a centered record.
// Retain all nonwrapping lags. Each positive lag represents both signs.
export function lagSpectrum(values,rate){
  const n=values.length;
  const {centered,energy,correlations}=correlogram(values,n-1);
  const covariance=correlations.map(r=>r===null?0:energy*r/n);
  const bins=Array.from({length:Math.floor(n/2)+1},(_,k)=>{
    const angle=2*Math.PI*k/n;
    const scale=(k===0||2*k===n?1:2)/rate;
    const terms=covariance.map((v,h)=>scale*(h?2:1)*v*Math.cos(angle*h));
    let re=0,im=0;
    centered.forEach((v,t)=>{
      re+=v*Math.cos(angle*t);
      im-=v*Math.sin(angle*t);
    });
    return {terms,fromLags:terms.reduce((a,b)=>a+b,0),direct:scale*(re*re+im*im)/n};
  });
  return {bins,df:rate/n,meanSquare:energy/n};
}
