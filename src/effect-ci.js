import {intervals} from './intervals.js';
import {average} from './runs.js';

// Each independently sampled group has its own jackknife center and size.
export function acceleration(groups) {
  let squares=0,cubes=0;
  for(const values of groups) {
    if(values.length<2 || !values.every(Number.isFinite)) return null;
    if(values.every(v=>v===values[0])) continue;
    const m=average(values),weight=(values.length-1)/values.length;
    for(const v of values) {
      const d=(m-v)*weight;
      squares+=d*d;
      cubes+=d**3;
    }
  }
  return squares?cubes/(6*squares**1.5):null;
}

export function omitEach(data,stat) {
  return data.map((_,i)=>stat(data.slice(0,i).concat(data.slice(i+1))));
}

export function effectDomain(values,estimate,ends,pending,lower=-Infinity,upper=Infinity) {
  let min=estimate,max=estimate;
  for(const group of [values,ends||[],[pending]]) for(const v of group) {
    if(!Number.isFinite(v)) continue;
    min=Math.min(min,v);
    max=Math.max(max,v);
  }
  const pad=Math.max((max-min)*.08,Math.max(1,Math.abs(estimate))*.0005);
  return [Math.max(lower,min-pad),Math.min(upper,max+pad)];
}

export function confidence(root,refresh) {
  const controls=document.createElement('div');
  controls.className='bar confidence';
  controls.innerHTML='<label>Confidence <input type="range" min="80" max="99" value="95"><output>95%</output></label>'
    +'<label>Interval <select><option value="percentile">Percentile</option><option value="basic">Pivotal</option><option value="bca">BCa</option></select></label>';
  root.querySelector('.bar').after(controls);
  const slider=controls.querySelector('input'),method=controls.querySelector('select');
  const settings={
    get level(){return +slider.value;},
    get method(){return method.value;},
    get title(){return slider.value+'% '+method.selectedOptions[0].text;},
    get minimum(){return Math.max(40,Math.ceil(200/(100-this.level)));},
    bounds(values,estimate,jack) {
      if(values.length<this.minimum) return null;
      const sorted=values.slice().sort((a,b)=>a-b);
      const a=this.method==='bca'?jack():null;
      return intervals(sorted,estimate,a,this.level)[this.method];
    },
    message(n){return n<this.minimum?'Interval after '+this.minimum+' draws':'BCa unavailable · insufficient variation';}
  };
  slider.oninput=()=>{
    controls.querySelector('output').value=slider.value+'%';
    refresh();
  };
  method.onchange=refresh;
  return settings;
}
