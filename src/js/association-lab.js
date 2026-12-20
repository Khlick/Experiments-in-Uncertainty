import {biasPanel} from './mi-bias.js';
import {markNull,alphaControl} from './rejection.js';
import {bindExpand} from './expand.js';
import {pairDraw,flight} from './pair-flight.js';
import {acceleration,omitEach,effectDomain,confidence} from './effect-ci.js';
import {dot,line,label,orange,teal} from './plot.js';

const fmt=v=>Number(v.toPrecision(4));
export function inference(id,compare=false) {
  const root=document.getElementById(id);
  root.innerHTML=`<div class="bar"><button data-n="1">One draw</button><button class="playDraw">Play</button><label>Speed <input type="range" min=".25" max="5" step=".25" value="1"><output>1×</output></label><button data-n="100">Add 100</button><button data-n="1000">Add 1,000</button><button data-n="0">Reset</button><span></span><button class="expand"></button></div>
    <div class="boxPlots">${['Null · break pairs','Effects · keep pairs'].map(title=>
      '<figure><h3>'+title+'</h3><svg viewBox="0 -145 440 400" role="img" aria-label="'+title+'"></svg><figcaption></figcaption></figure>').join('')}</div>
    <p class="flightKey">Teal carries x and orange carries y. Rings mark repeated pairs. One draw and Play animate the calculation. Batch buttons fill the histograms immediately.</p>`;
  if(compare) {
    root.querySelector('.flightKey').textContent='Both panels break the same pairs. The orange dot tracks the latest estimate. Orange bars count the upper tail for each method.';
    root.querySelector('[data-n="100"]').dataset.n=99;
    root.querySelector('[data-n="99"]').textContent='Add 99';
  }
  root.insertAdjacentHTML('beforeend','<p class="alphaKey">Purple hatching marks the estimated rejection region after 99 draws. Orange counts the observed tail.</p>');
  bindExpand(root.querySelector('.expand'));
  let points,measure,target,oneSided,estimates,values,latest,skipped,gridSize;
  const plots=root.querySelectorAll('figure');
  const play=root.querySelector('.playDraw'),speed=root.querySelector('input');
  speed.oninput=()=>{speed.nextElementSibling.value=speed.value+'×';};
  const alpha=alphaControl(play.nextElementSibling,()=>{
    plots.forEach(figure=>figure.querySelector('svg').refreshAlpha?.());
  },id+'Alpha');
  let frame,playing=false,resume,jack;
  const ci=compare?null:confidence(root,()=>{stop();draw();});
  const bias=id==='miTest'?biasPanel(root,()=>{stop();draw();}):null;
  function draw(pending) {
    const view=bias?.(values[1],estimates[1]);
    const offset=view?.shift??0;
    const displayed=offset?[values[0],values[1].map(v=>v-offset)]:values;
    if(view) {
      root.querySelector('.confidence').hidden=view.centered;
      plots[1].querySelector('h3').textContent=view.centered?'Effects · recentered':'Effects · raw bootstrap';
    }
    const animations=[];
    const invalid=estimates.includes(null);
    for(const b of root.querySelectorAll('button[data-n],.playDraw')) b.disabled=invalid;
    root.querySelector('span').textContent=invalid?'Undefined · change the data':
      compare?'Same permutations · bits':'Observed '+target+' = '+fmt(estimates[0]);
    const all=compare?values.flat().concat(estimates,0,...(pending||[]).map(d=>d.value??0)):
      values[0].concat(estimates[0],0,pending?.[0].value??0);
    const ends=ci?.bounds(values[1],estimates[1],()=>{
      if(jack===undefined) jack=acceleration([omitEach(points,measure)]);
      return jack;
    });
    const bound=all.reduce((m,v)=>Math.max(m,Math.abs(v)),.01);
    const commonLo=compare?all.reduce((m,v)=>Math.min(m,v),0)-bound*.06:oneSided?0:-bound*1.06;
    const commonHi=bound*1.06;
    const count=compare?100:32, width=368/count;
    const correlation=target==='Pearson'||target==='Spearman';
    const scales=displayed.map((row,i)=>{
      let [lo,hi]=[commonLo,commonHi];
      if(i===1 && !compare && !invalid) {
        // Keep the horizontal reference frame fixed while translating the MI draws.
        if(view) {
          const shift=view.stats?.bias??0;
          const range=values[i].concat(values[i].map(v=>v-shift),ends??[]);
          if(view.stats) range.push(view.stats.corrected);
          if(pending) range.push(pending[i].value,pending[i].value-shift);
          [lo,hi]=effectDomain(range,estimates[i]);
        } else {
          [lo,hi]=effectDomain(row,estimates[i],ends,pending?.[i].value,
            correlation?-1:oneSided?0:-Infinity,correlation?1:Infinity);
        }
      } else if(correlation) [lo,hi]=[-1,1];
      const x=v=>42+368*(v-lo)/(hi-lo);
      const bin=v=>Math.max(0,Math.min(count-1,Math.floor(count*(v-lo)/(hi-lo))));
      const counts=Array(count).fill(0);
      for(const v of row) counts[bin(v)]++;
      return {lo,hi,x,bin,peak:Math.max(5,...counts)};
    });
    plots.forEach((figure,i)=>{
      const effects=!compare && i===1;
      const observed=estimates[i];
      const {lo,hi,x,bin}=scales[i];
      if(compare) figure.querySelector('h3').textContent=target[i]+(observed===null?'':' · '+fmt(observed)+' bits');
      const row=displayed[i],bins=Array.from({length:count},()=>[0,0]);
      let tail=0,ink='';

      for(const v of row) {
        const extreme=!effects && (oneSided?v>=observed-1e-12:Math.abs(v)>=Math.abs(observed)-1e-12);
        if(extreme) tail++;
        bins[bin(v)][Number(extreme)]++;
      }
      const peak=compare?Math.max(...scales.map(s=>s.peak)):scales[i].peak;
      if(compare) ink+=line(x(0),99,x(0),214,'currentColor','2 4')+label(x(0),94,0);
      ink+=line(42,214,410,214)+label(37,111,peak,'end')+line(42,106,410,106,'var(--grid)');
      bins.forEach((counts,j)=>{
        let y=214;
        counts.forEach((c,b)=>{
          const h=108*c/peak;
          y-=h;
          if(c) ink+='<rect '+(effects && view?'fill-opacity="0.52" ':'')+'x="'+(42+j*width)+'" y="'+y+'" width="'+(width-.6)+'" height="'+h+'" fill="'+(b?orange:teal)+'"/>';
        });
      });

      if(correlation) {
        for(const edge of [-1,1]) {
          if(edge>=lo && edge<=hi) ink+=line(x(edge),101,x(edge),220,'currentColor');
        }
      }
      for(const v of (correlation && !effects?[-1,-.5,0,.5,1]:[lo,(lo+hi)/2,hi])) ink+=label(x(v),237,fmt(v));
      if(effects && view?.stats) {
        if(lo<0 && hi>0) ink+=line(x(0),100,x(0),214,'var(--muted)','2 4');
        ink+='<g stroke-width="2.5">'+line(x(view.stats.mean),97,x(view.stats.mean),214,teal);
        if(view.corrected!==null) ink+=line(x(view.corrected),97,x(view.corrected),214,'var(--reject)','7 3 2 3');
        ink+='</g>';
      }
      if(observed!==null) ink+=line(x(observed),96,x(observed),214,orange,'5 3');
      if(!i && !oneSided) ink+=line(x(-observed),96,x(-observed),214,orange,'5 3');
      const raw=(pending||latest)[i];
      const sample=effects && view?.centered && raw?{...raw,value:raw.value-offset}:raw;
      const index=bin(sample?.value??0);
      const landing=[42+width*(index+.5),209-108*(bins[index][0]+bins[index][1])/peak];
      if(!pending && sample && sample.value!==null) ink+=dot(...landing,4,orange);
      const motion=flight(points,sample,effects,compare?'MI (bits)':effects && view?.centered?'Shifted MI (bits)':target,landing,gridSize,compare && i===1,gridSize>0 && !compare);
      let text=row.length+(row.length===1?' draw':' draws');
      if(effects && view?.centered) {
        text+=' · Display mean '+fmt(observed)+' bits';
      } else if(effects && ends) {
        for(const v of ends) if(v>=lo && v<=hi) ink+=line(x(v),99,x(v),214,'currentColor','3 3');
        text+=' · '+ci.title+' ['+ends.map(fmt).join(', ')+']';
        if(ends.some(v=>v<lo||v>hi)) text+=' · Outside parameter range';
      } else if(effects) text+=' · '+ci.message(row.length);
      else if(row.length) text+=' · '+tail+' extreme · p ≈ '+fmt((tail+1)/(row.length+1));
      if(effects && skipped) text+=' · '+skipped+' undefined omitted';
      const svg=figure.querySelector('svg');
      svg.innerHTML=ink+'<g class="pairFlight">'+motion(pending?0:1)+'</g>';
      const layer=svg.lastElementChild;
      if(!effects) {
        svg.id=id+'Null'+i;
        markNull(svg,alpha,row,!oneSided,x,lo,hi,106,214);
      }
      if(pending) animations.push(t=>{layer.innerHTML=motion(t);});
      if(correlation && effects) text+=' · Zoom within [−1, 1]';
      figure.querySelector('figcaption').textContent=text;
    });
    return animations;
  }
  function sample() {
    if(compare) {
      const [permutation]=pairDraw(points);
      return measure.map(stat=>({...permutation,...stat(permutation.rows)}));
    }
    return pairDraw(points).map(d=>({...d,value:measure(d.rows)}));
  }
  function commit(next) {
    latest=next;
    next.forEach(({value},i)=>{
      if(value===null) skipped++;
      else values[i].push(value);
    });
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame=resume=null;
    playing=false;
    play.textContent='Play';
  }
  function animate() {
    const next=sample(),animations=draw(next);
    let elapsed=0,previous,landed=false;
    function tick(now) {
      elapsed+=(now-previous)*Number(speed.value);
      previous=now;
      if(elapsed<3000) {
        animations.forEach(update=>update(elapsed/3000));
      } else if(!landed) {
        commit(next);
        draw();
        landed=true;
        if(!playing) return stop();
      }
      if(elapsed>=3550) return animate();
      frame=requestAnimationFrame(tick);
    }
    resume=()=>{
      previous=performance.now();
      play.textContent='Pause';
      frame=requestAnimationFrame(tick);
    };
    resume();
  }
  function run(n) {
    stop();
    if(!n) {values=[[],[]];latest=[];skipped=0;}
    if(n===1) return animate();
    if(compare && n>1) {
      let remaining=n;
      function chunk() {
        const start=performance.now();
        while(remaining && performance.now()-start<36) {
          commit(sample());
          remaining--;
        }
        draw();
        if(remaining) {
          root.querySelector('span').textContent=remaining+' remaining';
          play.textContent='Stop';
          frame=requestAnimationFrame(chunk);
        } else stop();
      }
      chunk();
      return;
    }
    for(let j=0;j<n;j++) commit(sample());
    draw();
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=null;
    play.textContent='Resume';
  }
  play.onclick=()=>{
    if(frame && !resume) {stop();draw();return;}
    if(frame) return pause();
    if(resume) return resume();
    playing=true;
    animate();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden && frame) {if(resume) pause();else {stop();draw();}}});
  root.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>run(+b.dataset.n));
  return (data,stat,name,upper=false,bins=0)=>{
    jack=undefined;
    gridSize=bins; points=data; measure=stat; target=name; oneSided=upper;
    if(bins && !compare) root.querySelector('.flightKey').textContent='Each square represents a joint bin. On the left, shuffle y bins. On the right, copy joint cells with replacement. Stronger teal means more observations.';
    estimates=compare?measure.map(stat=>stat(points).value):Array(2).fill(measure(points));
    run(0);
  };
}
