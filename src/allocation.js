import {shuffle} from './inference.js';
import {average} from './runs.js';

// Each lot has the same six centered offsets, in different orders.
const offsets = [-1,2,-3,1,3,-2, 3,-2,1,-3,-1,2];
export const lots = offsets.map((_,i)=>i<6 ? 0 : 1);
const balanced = n=>Array.from({length:n},(_,i)=>Number(i>=n/2));

export function assign(blocked,random=Math.random) {
  const draw = n=>shuffle([balanced(n)],random)[0];
  return blocked ? [...draw(6),...draw(6)] : draw(12);
}

export function experiment(plan,gap,effect) {
  const baseline = offsets.map((offset,i)=>20+offset+lots[i]*gap);
  const measured = baseline.map((v,i)=>v+plan[i]*effect);
  const byTreatment = [0,1].map(t=>measured.filter((_,i)=>plan[i]===t));
  const share = [0,1].map(t=>lots.filter((lot,i)=>lot && plan[i]===t).length/byTreatment[t].length);
  const difference = byTreatment.every(row=>row.length) ? average(byTreatment[1])-average(byTreatment[0]) : null;
  return {baseline,byTreatment,difference,share};
}

// 0 means standard first, 1 means new first. Residue affects only the
// standard measurement following the new lubricant.
export function sequence(plan,period,residue) {
  const values = plan.map(first=>first ? -period-residue : period);
  return {values,contrast:average(values)};
}
