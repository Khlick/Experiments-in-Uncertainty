export function normal() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}
export const gaussian = z => Math.exp(-z*z/2) / Math.sqrt(2*Math.PI);
// A split normal joins two half-normal curves at their common mode.
// Choose each side in proportion to its width, then reflect for left skew.
function splitNormal(direction) {
  const narrow = 0.25;
  const mean = direction * (1-narrow) * Math.sqrt(2/Math.PI);
  const sd = Math.sqrt(1-narrow+narrow*narrow-mean*mean);
  return {
    mean, sd, domain:direction > 0 ? [-1,4] : [-4,1],
    draw:() => direction * Math.abs(normal()) * (Math.random() < 1/(1+narrow) ? 1 : -narrow),
    pdf:x => 2 * gaussian(direction*x < 0 ? x/narrow : x) / (1+narrow)
  };
}
export const populations = {
  right:splitNormal(1), left:splitNormal(-1),
  normal:{mean:0, sd:1, domain:[-4,4], draw:normal, pdf:gaussian},
  uniform:{mean:.5, sd:1/Math.sqrt(12), domain:[-.25,1.25], draw:Math.random,
    pdf:x => x >= 0 && x <= 1 ? 1 : 0, bounds:[0,1]}
};

// Sort once per sample and interpolate all three quartiles on the same ranks.
function summarize(sample, population) {
  const n = sample.length;
  const mean = sample.reduce((sum,x) => sum+x,0)/n;
  const variance = sample.reduce((sum,x) => sum+(x-mean)**2,0)/(n-1);
  const sorted = [...sample].sort((a,b) => a-b);
  function quantile(p) {
    const index = (n-1)*p;
    const lower = Math.floor(index);
    return sorted[lower] + (index-lower)*(sorted[Math.ceil(index)]-sorted[lower]);
  }
  return {
    mean, median:quantile(.5), q1:quantile(.25), q3:quantile(.75),
    range:sorted[n-1]-sorted[0],
    student:(mean-population.mean)/Math.sqrt(variance/n)
  };
}

// Normalize the t density using its recurrence in steps of two degrees of freedom.
export function studentDensity(df) {
  let scale = df%2 ? 1/Math.PI : 1/Math.sqrt(8);
  for (let k = df%2 ? 1 : 2; k < df; k += 2) {
    scale *= (k+1)/Math.sqrt(k*(k+2));
  }
  return x => scale*(1+x*x/df)**(-(df+1)/2);
}

// One pilot run estimates all non-mean reference scales for this population and n.
const references = new Map();
function reference(population, type, n) {
  if (type === 'mean') return {center:population.mean, se:population.sd/Math.sqrt(n)};
  const key = [population.mean,population.sd,n].join('/');
  if (!references.has(key)) {
    const types = ['median','q1','q3','range'];
    const estimates = Object.fromEntries(types.map(t => [t,{center:0,sum:0}]));
    const repetitions = 5000;
    for (let i=1; i<=repetitions; i++) {
      const summary = summarize(Array.from({length:n},population.draw),population);
      for (const t of types) {
        const estimate = estimates[t];
        const delta = summary[t]-estimate.center;
        estimate.center += delta/i;
        estimate.sum += delta*(summary[t]-estimate.center);
      }
    }
    for (const estimate of Object.values(estimates)) {
      estimate.se = Math.sqrt(estimate.sum/(repetitions-1));
    }
    references.set(key,estimates);
  }
  return references.get(key)[type];
}

export function experiment(population,n) {
  const tDensity = studentDensity(n-1);
  const values = [];
  let latest, type, center, se;
  function select(statistic) {
    type = statistic;
    ({center,se} = reference(population,type,n));
  }
  function project({sample,summary}) {
    const raw = summary[type];
    return {sample,summary,raw,standard:(raw-center)/se,student:summary.student};
  }
  function draw() {
    const sample = Array.from({length:n},population.draw);
    return project({sample,summary:summarize(sample,population)});
  }
  function record(result) {
    latest = result;
    values.push(result.summary);
  }
  function view(mode, fixedDomain) {
    const radius = Math.ceil(400*se)/100;
    const rawDomain = [center-radius,center+radius];
    const domain = fixedDomain || (mode === 'raw' ? rawDomain : mode === 'student' ? [-6,6] : [-4,4]);
    const bins = Array(44).fill(0);
    const width = (domain[1]-domain[0])/bins.length;
    let outside = 0, within = 0, below = 0;
    let average = 0, squares = 0, count = 0;
    for (const result of values) {
      // Estimate the spread across batches on the raw statistic scale.
      const delta = result[type]-average;
      average += delta / ++count;
      squares += delta*(result[type]-average);
      if (result[type] < center-1.96*se) below++;
      if (Math.abs(result[type]-center) <= 1.96*se) within++;
      const value = mode === 'raw' ? result[type] : mode === 'student' ? result.student : (result[type]-center)/se;
      const index = Math.floor((value-domain[0])/width);
      if (index >= 0 && index < bins.length) bins[index]++;
      else outside++;
    }
    const curve = mode === 'raw' ? x => gaussian((x-center)/se)/se
      : mode === 'student' ? tDensity : gaussian;
    return {domain,curve,outside,within,below,center,se,spread:count>1 ? Math.sqrt(squares/(count-1)) : null,latest:latest && project(latest),count:values.length,
      bars:bins.map(f => values.length ? f/(values.length*width) : 0)};
  }
  return {draw,record,view,select};
}

// Integrate outward from zero using symmetry and interpolate the last step.
export function cutoff(pdf,level) {
  const step=.001;
  let area=0, previous=pdf(0);
  for(let i=1;i<=6000;i++) {
    const next=pdf(i*step);
    const slice=step*(previous+next)/2;
    if(area+slice>=level/2) return step*(i-1+(level/2-area)/slice);
    area+=slice;
    previous=next;
  }
  throw new RangeError('Critical value outside the supported range');
}
