import {gaussian} from './sampling.js';

// Extend independent histories only as needed. Hidden runs retain their flips.
export function coinRuns(rows,runs,n,random=Math.random){
  for(let i=1;i<runs;i++){
    const row=rows[i]??=[];
    while(row.length<n) row.push((row.at(-1)??0)+Number(random()<.5));
  }
  return rows.slice(0,runs);
}

export function fractionSpread(rows,n,p=.5){
  if(!n) return {model:null,observed:null};
  const fractions=rows.map(row=>row[n-1]/n);
  const mean=fractions.reduce((s,v)=>s+v,0)/fractions.length;
  const ss=fractions.reduce((s,v)=>s+(v-mean)**2,0);
  return {model:Math.sqrt(p*(1-p)/n),observed:rows.length>1?Math.sqrt(ss/(rows.length-1)):null};
}

export const ways = sum => 6-Math.abs(7-sum);
export const die = () => 1+Math.floor(Math.random()*6);

// Extend the probability table one trial at a time, including p = 0 and 1.
export function binomial(n,p) {
  const mass = Array(n+1).fill(0);
  mass[0] = 1;
  for (let trial=1; trial<=n; trial++) {
    for (let k=trial; k>0; k--) mass[k] = mass[k]*(1-p)+mass[k-1]*p;
    mass[0] *= 1-p;
  }
  return mass;
}

// Integrate the normal density over the unit interval centered on k.
export function approximation(n,p) {
  const sd = Math.sqrt(n*p*(1-p));
  if (!sd) return [];
  return Array.from({length:n+1},(_,k) => {
    const a = Math.max(-9,(k-.5-n*p)/sd);
    const b = Math.min(9,(k+.5-n*p)/sd);
    if (a>=b) return 0;
    const step = (b-a)/100;
    let area = 0;
    for (let i=0;i<100;i++) area += step*gaussian(a+(i+.5)*step);
    return area;
  });
}

export function openDoor(prize,pick) {
  const empty = [0,1,2].filter(i => i!==prize && i!==pick);
  return empty[Math.floor(Math.random()*empty.length)];
}

// Integer beta shapes. The normalizing constant is a times (a+b-1 choose a).
export function beta(a,b) {
  let c=a;
  for(let i=1;i<=a;i++) c*=(b-1+i)/i;
  return p=>c*p**(a-1)*(1-p)**(b-1);
}
