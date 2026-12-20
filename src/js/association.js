// Ten illustrative (displacement in mm, conditioned output in mV) pairs.
// Keep the original precision and fit before rounding for display.
export const calibration = [
  [3.96,4.212], [8,7.981], [7.75,6.954], [2.83,2.461], [2.39,2.655],
  [6.18,6.169], [8.80,8.359], [4.60,4.367], [7.05,7.157], [3.44,3.065]
];

export function fit(points) {
  const n = points.length;
  const mx = points.reduce((sum,[x]) => sum+x,0)/n;
  const my = points.reduce((sum,[,y]) => sum+y,0)/n;
  let xx=0, yy=0, xy=0;
  for (const [x,y] of points) {
    xx += (x-mx)**2;
    yy += (y-my)**2;
    xy += (x-mx)*(y-my);
  }
  if (points.every(([x])=>x===points[0][0]) || !xx) throw new RangeError('A slope requires distinct x values.');
  const slope = xy/xx;
  const intercept = my-slope*mx;
  const predict = x => intercept+slope*x;
  const residuals = points.map(([x,y]) => y-predict(x));
  const sse = residuals.reduce((sum,e) => sum+e*e,0);
  const varies = yy>0 && points.some(([,y])=>y!==points[0][1]);
  const r = varies ? Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))) : null;
  return {mx,my,xx,xy,slope,intercept,predict,residuals,sse,r,
    r2:varies ? 1-sse/yy : null, rmse:Math.sqrt(sse/n)};
}

export function crossValidation(points) {
  const errors = points.map(([x,y],i) => {
    const others = points.filter((_,j) => j!==i);
    return y-fit(others).predict(x);
  });
  return Math.sqrt(errors.reduce((sum,e) => sum+e*e,0)/errors.length);
}

// Bin indices are discrete variables. This measures their empirical MI in bits.
export function information(cells,bins) {
  const joint = Array.from({length:bins},() => Array(bins).fill(0));
  const rows = Array(bins).fill(0), cols = Array(bins).fill(0);
  const n = cells.length;
  for (const [i,j] of cells) {
    joint[i][j]++;
    cols[i]++;
    rows[j]++;
  }
  let bits = 0;
  joint.forEach((col,i) => col.forEach((k,j) => {
    if (k) bits += k/n * Math.log2(k*n/(cols[i]*rows[j]));
  }));
  return {joint,cols,rows,bits};
}

export function shuffle(values,random=Math.random) {
  const copy = values.slice();
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}
