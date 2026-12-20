import {normal,gaussian} from './sampling.js';
import {estimate} from './intervals.js';

// The second smallest of six independent uniforms has a Beta(2,5) law.
function skew(left) {
  const map = u => left ? 95-90*u : 5+90*u;
  return {
    mean:map(2/7), median:map(.26444998329566), sd:90*Math.sqrt(10/392),
    draw() {
      let first = 1, second = 1;
      for (let i=0;i<6;i++) {
        const u = Math.random();
        if (u<first) { second = first; first = u; }
        else if (u<second) second = u;
      }
      return map(second);
    },
    pdf(v) {
      const u = (left ? 95-v : v-5)/90;
      return u>=0 && u<=1 ? 30*u*(1-u)**4/90 : 0;
    }
  };
}

export const models = {
  normal:{mean:50,median:50,sd:10,draw:()=>50+10*normal(),pdf:v=>gaussian((v-50)/10)/10},
  uniform:{mean:50,median:50,sd:60/Math.sqrt(12),draw:()=>20+60*Math.random(),pdf:v=>v>=20 && v<=80 ? 1/60 : 0},
  left:skew(true),right:skew(false)
};

export function theory(model,stat,n,level) {
  const mean = stat==='Mean';
  const target = mean ? model.mean : model.median;
  const se = (mean ? model.sd : 1/(2*model.pdf(target)))/Math.sqrt(n);
  const z = {80:1.281551566,90:1.644853627,95:1.959963985,99:2.575829304}[level];
  return {model,stat,n,level,target,se,margin:z*se};
}

export function replicate({model,stat,n,target,margin}) {
  const sample = Array.from({length:n},()=>model.draw()).sort((a,b)=>a-b);
  const value = estimate(sample,stat);
  const low = value-margin, high = value+margin;
  return {sample,value,low,high,hit:low<=target && target<=high};
}
