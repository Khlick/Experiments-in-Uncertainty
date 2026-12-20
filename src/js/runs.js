export const average = values => values.reduce((s,x) => s+x,0)/values.length;

// Reflect each list about 20. With 2m+1 observations the sample variance
// equals the mean squared distance of the m positive offsets.
export const runs = [
  [1,1,1,2,2,2,3,3,4,4,5,5,6,7,8,10],
  [5,6,6,6,7,7,7,7,8,8,8,8,9,9,9,10],
  [1,1,1,2,2,2,3,3,3,4,4,4,5,5,6,16]
].map(offsets => {
  const scale = 5 / Math.sqrt(average(offsets.map(x => x*x)));
  return [20,...offsets.flatMap(x => [20-x*scale,20+x*scale])].sort((a,b) => a-b);
});

export function swarm(xs, diameter) {
  const ys = [];
  xs.forEach((x,i) => {
    const candidates = [0];
    for (let j=0;j<i;j++) {
      const dx = x-xs[j];
      if (Math.abs(dx) >= diameter) continue;
      const dy = Math.sqrt(diameter**2-dx**2);
      candidates.push(ys[j]+dy,ys[j]-dy);
    }
    ys.push(candidates.sort((a,b) => Math.abs(a)-Math.abs(b)).find(y =>
      ys.every((v,j) => Math.hypot(y-v,x-xs[j]) >= diameter-1e-8)));
  });
  return ys;
}

export function box(sorted) {
  // Each run has 33 observations, so all three quartiles land on ranks.
  const q1 = sorted[8], median = sorted[16], q3 = sorted[24];
  const fence = 1.5*(q3-q1);
  const inside = sorted.filter(v => v>=q1-fence && v<=q3+fence);
  return {q1,median,q3,low:inside[0],high:inside.at(-1)};
}
