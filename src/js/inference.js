import {average,runs} from './runs.js';
import {gaussian,cutoff as centralCutoff} from './sampling.js';

export function bootstrap(row,random=Math.random) {
  return row.map(() => row[Math.floor(random()*row.length)]);
}

export function quantile(sorted,p) {
  const rank = p*(sorted.length-1), i = Math.floor(rank);
  return sorted[i]+(rank-i)*(sorted[Math.ceil(rank)]-sorted[i]);
}

export function machines(gap,sd,middleSD=sd) {
  return [-gap,0,gap].map((shift,i) => runs[0].map(t => 20+shift+(t-20)*(i===1 ? middleSD : sd)/5));
}

export function shuffle(groups,random=Math.random) {
  const pool = groups.flat();
  for (let i=pool.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1));
    [pool[i],pool[j]] = [pool[j],pool[i]];
  }
  let start = 0;
  return groups.map(row => pool.slice(start,start+=row.length));
}

export function anova(groups) {
  const all = groups.flat(), grand = average(all);
  let between = 0, within = 0;
  for (const group of groups) {
    const mean = average(group);
    between += group.length*(mean-grand)**2;
    for (const x of group) within += (x-mean)**2;
  }
  const msb = between/(groups.length-1), msw = within/(all.length-groups.length);
  return {msb,msw,f:msb/msw};
}

// Known population SD = 5 seconds. One-sided standard normal critical values.
export function testDesign(n,delta,alpha,sd=5) {
  const critical = centralCutoff(gaussian,1-2*alpha/100);
  const se = sd/Math.sqrt(n);
  const cutoff = 20+critical*se;
  const z = Math.max(-9,critical-delta/se);
  const step = (9-z)/1000;
  let power = 0;
  for (let i=0;i<1000;i++) power += step*gaussian(z+(i+.5)*step);
  return {se,cutoff,power:Math.min(1,power)};
}

// A cyclic shift breaks the match while preserving both marginal samples.
export function paired(shift) {
  const before = [13,18,15,22,19,24,21,27,17,23,16,25];
  const after = before.map((v,i) => v+[-1,0,1][i%3]+1);
  const matched = after.map((_,i) => after[(i+shift)%after.length]);
  const differences = matched.map((v,i) => v-before[i]);
  const mean = average(differences);
  const se = Math.sqrt(average(differences.map(v => (v-mean)**2))/(before.length-1));
  return {before,matched,differences,mean,se};
}

export function contingency(deadline) {
  const counts = runs.map(row => row.filter(v => v>deadline).length);
  const expected = average(counts), n = runs[0].length;
  const cells = counts.map(k => [[k,expected],[n-k,n-expected]]);
  const chi = expected===0 || expected===n ? null :
    cells.flat().reduce((s,[o,e]) => s+(o-e)**2/e,0);
  return {cells,chi,small:Math.min(expected,n-expected)<5};
}

// Kelly, The Meat-Ant Experiment, Table 3.2. Butter code -1.
export const antCounts = [
  [18,29,42,42,31,21,38,25],
  [43,59,22,24,36,47,19,21],
  [44,34,36,48,54,65,59,53]
];

// Split a bin at the observed statistic so ties and near misses stay distinct.
export function permutationCounts(observed) {
  const edges = Array.from({length:41},(_,i)=>i/4);
  if (!edges.includes(observed)) edges.push(observed);
  edges.sort((a,b)=>a-b);
  const bins = edges.map(low => ({low,count:0}));
  let total = 0, tail = 0;
  return {
    bins,
    get total() { return total; },
    get tail() { return tail; },
    get p() { return (tail+1)/(total+1); },
    add(f) {
      if (Math.abs(f-observed)<1e-12) f = observed;
      bins.findLast(bin=>bin.low<=f).count++;
      total++;
      if (f>=observed) tail++;
    }
  };
}

export function pooledDraw(groups,random=Math.random) {
  const pool=groups.flat();
  const indices=groups.map(row=>row.map(()=>Math.floor(random()*pool.length)));
  return {indices,groups:indices.map(row=>row.map(i=>pool[i]))};
}
