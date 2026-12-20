export function paySummary(sorted,key){
  const n=sorted.length;
  if(!n) return null;
  const median=(sorted[Math.floor((n-1)/2)][key]+sorted[Math.floor(n/2)][key])/2;
  return {median,mean:sorted.reduce((sum,r)=>sum+r[key],0)/n};
}
// Partial Fisher–Yates shuffle keeps each record equally likely without replacing it.
export function drawPay(rows,key,random=Math.random){
  const copy=rows.slice(),n=Math.min(50,copy.length);
  for(let i=0;i<n;i++){
    const j=i+Math.floor(random()*(copy.length-i));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy.slice(0,n).sort((a,b)=>a[key]-b[key]);
}
export function payBins(rows,key,low,high){
  // Use a separate overflow bar to leave detail visible in the main distribution.
  const span=Math.max(1,high-low);
  const width=Math.max(1,Math.ceil(Math.min(span,400000)/32));
  const count=Math.min(32,Math.ceil((span+1)/width));
  const bins=Array.from({length:count},()=>0);
  let overflow=0;
  for(const row of rows){
    const i=Math.floor((row[key]-low)/width);
    if(i<count) bins[i]++;
    else overflow++;
  }
  return {bins,width,overflow,end:low+count*width};
}
