import {crestPlot,advanceGas} from './crest.js';
import {normal} from './sampling.js';

const canvas = document.querySelector('#ensemble');
const ctx = canvas.getContext('2d');
ctx.scale(2,2);
const pause = document.querySelector('#pause');
const inject = document.querySelector('#inject');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const n = 60, B = 200, levels = [.35,.65,1,1.4];
const drawDuration = 8/B;
const wave = t => Math.sin(4*Math.PI*t);
const clamp = t => Math.min(1,Math.max(0,t));
const smooth = t => { const u = clamp(t); return u*u*(3-2*u); };
const mix = (a,b,t) => a+(b-a)*t;
const x = t => 36+548*t;
const y = v => 144-49*v;
let time = reduced.matches ? 16 : 0, playing = !reduced.matches;
const duration=41, horizon=48, crest=8;
let plot, walks, rows, draws, fits, estimate, level = 0, previous, frame;

// Only the first loop needs a generated cloud. Later loops inherit the released gas.
function cloud() {
  return Array.from({length:B},(_,i)=>{
    const angle=Math.random()*2*Math.PI;
    return {
      x:6+608*(i%20+Math.random())/20,
      y:6+291*(Math.floor(i/20)+Math.random())/10,
      vx:Math.cos(angle),vy:Math.sin(angle)
    };
  });
}
const cloudSpeed=74;
let opening, released, scale;
function walls(p) {
  if(p.x<5 || p.x>615) {p.x= Math.max(5,Math.min(615,p.x));p.vx*=-1;}
  if(p.y<5 || p.y>298) {p.y= Math.max(5,Math.min(298,p.y));p.vy*=-1;}
}

function settleCloud(dt) {
  const free=opening.filter(p=>!p.row);
  advanceGas(free,3.4,walls,dt*cloudSpeed);
  // Choose a nearby particle at each reading’s release time, while the
  // remaining particles continue moving independently.
  for(const row of rows){
    if(row.captured || time<row.start) continue;
    const distance=p=>(p.x-x(row.t))**2+(p.y-y(row.readings[level]*scale))**2;
    const nearest=free.reduce((a,b)=>distance(a)<distance(b)?a:b);
    nearest.row=row;
    row.captured=true;
    free.splice(free.indexOf(nearest),1);
  }
}

function experiment() {
  rows = Array.from({length:n},(_,i) => {
    const t = (i+.5)/n, s = wave(t);
    let noise = 0;
    const readings = levels.map((sd,j) => {
      noise += Math.sqrt(sd*sd-(levels[j-1] || 0)**2)*normal();
      return s+noise;
    });
    return {t,s,readings,start:3.6+1.3*Math.random()};
  });
  draws = Array.from({length:B},() => {
    const counts = new Uint8Array(n);
    for (let j=0;j<n;j++) counts[Math.floor(Math.random()*n)]++;
    return counts;
  });
  walks = draws.map(() => {
    let offset = 0;
    return [0,...Array.from({length:horizon},()=>offset += normal()/8)];
  });
  scale=Math.min(1,123/(49*Math.max(...rows.flatMap(r=>r.readings.map(Math.abs)))));
  opening=released ?? cloud();
  released=null;
  refit();
}

function fit(counts) {
  let xy = 0, xx = 0;
  rows.forEach(({s,readings},i) => {
    const weight = counts ? counts[i] : 1;
    xy += weight*s*readings[level];
    xx += weight*s*s;
  });
  return xy/xx;
}

function refit() {
  estimate = fit();
  fits = draws.map(fit);
  plot = crestPlot(fits.map((a,i)=>a+levels[level]*walks[i][crest]));
  const high=Math.max(...plot.pts.map(p=>p.rank));
  const delays=Array.from({length:18},()=>Math.random()*.45);
  for(const p of plot.pts){
    p.delay=delays[p.bin]+1.48*p.rank/Math.max(high,1);
    p.lift=9+Math.random()*13;
  }
  inject.textContent = level === levels.length-1 ? 'Restore signal' : 'Add noise';
  document.querySelector('#noiseLevel').textContent = 'SD '+levels[level].toFixed(2);
}

function dot(u,v,r,color,opacity) {
  ctx.globalAlpha = clamp(opacity);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(u,v,r,0,Math.PI*2);
  ctx.fill();
}
function curve(a,color,opacity,width,end) {
  if (opacity <= 0) return;
  ctx.strokeStyle = color;
  ctx.globalAlpha = clamp(opacity);
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let i=0;i<=160;i++) ctx.lineTo(mix(x(0),end,i/160),y(a*wave(i/160)));
  ctx.stroke();
}

function render(dt=0) {
  const style = getComputedStyle(canvas);
  const teal = style.getPropertyValue('--teal'), orange = style.getPropertyValue('--orange');
  const fade = smooth((time-20.3)/.95);
  const purple = style.getPropertyValue('--crest');
  // Expand the time domain as the forecast arrives, keeping its tip at x(1).
  const shown = horizon*smooth((time-14)/5);
  const end = x(64/(64+shown));
  const selected = Math.floor((time-6)/drawDuration);
  const active = selected>=0 && selected<B;
  const count = Math.max(0,Math.min(B,selected+1));
  ctx.clearRect(0,0,620,303);
  const future = (i,j) => y(scale*(fits[i]*wave(j/64)+levels[level]*walks[i][j]));
  const position = j => x((64+j)/(64+shown));
  const box = smooth((time-19.5)/1.2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,5,620,264);
  ctx.clip();
  for (let i=0;i<count && fade<1;i++) {
    curve(fits[i]*scale,teal,.07*(1-fade),1.3,end);
    if (!shown) continue;
    ctx.globalAlpha = .085*(1-fade);
    ctx.strokeStyle = purple;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const last = Math.floor(shown);
    for (let j=0;j<=last;j++) ctx.lineTo(position(j),future(i,j));
    if (shown>last) ctx.lineTo(x(1),mix(future(i,last),future(i,last+1),shown-last));
    ctx.stroke();
  }
  curve((active ? fits[selected] : estimate)*scale,orange,smooth((time-5)/1)*(1-fade),2.6,end);
  if(box && time<22.35){
    const w=mix(80,18,box);
    ctx.globalAlpha=box*(1-smooth((time-22)/.35));
    ctx.lineWidth=1.6;
    ctx.strokeStyle=purple;
    const heights=fits.map((_,i)=>future(i,crest));
    const top=mix(12,Math.min(...heights)-12,box);
    const bottom=mix(260,Math.max(...heights)+12,box);
    ctx.strokeRect(position(crest)-w/2,top,w,bottom-top);
  }
  ctx.restore();
  if(time<5.6){
    settleCloud(dt);
    for(const p of opening){
      if(!p.row){
        dot(p.x,p.y,3.4,teal,.5*(1-smooth((time-4.9)/.7)));
        continue;
      }
      const row=p.row, settle=smooth((time-row.start)/.52);
      dot(mix(p.x,x(row.t),settle),mix(p.y,y(row.readings[level]*scale),settle),
        3.4,teal,.5+.35*settle);
    }
  } else if(fade<1){
    rows.forEach((row,i)=>{
      const weight=active ? draws[selected][i] : 0;
      dot(mix(x(0),end,row.t),y(row.readings[level]*scale),
        3.4+weight,weight ? orange : teal,.85*(1-fade));
    });
  }
  if(box){
    const turn=smooth((time-22)/1.15), bars=smooth((time-26)/.65);
    const angle=turn*Math.PI/2;
    const center=y(plot.mean*scale);
    const melt=smooth((time-27)/3), heat=clamp((time-30)/7);
    const tint = heat===0 ? purple : heat===1 ? teal :
      `color-mix(in srgb, ${purple}, ${teal} ${100*smooth(heat)}%)`;
    const burst=clamp((time-37)/4);
    if(burst){
      // Open the density boundary and give the same particles an outward impulse.
      // Keep their positions and velocities through the loop boundary.
      if(!released){
        released=plot.pts.map(({x,y,vx,vy})=>{
          const angle=Math.atan2(y-155,x-310);
          return {x,y,vx:vx+.85*Math.cos(angle),vy:vy+.85*Math.sin(angle)};
        });
        const rms=Math.sqrt(released.reduce((s,p)=>s+p.vx**2+p.vy**2,0)/B);
        for(const p of released){p.vx/=rms;p.vy/=rms;}
      }
      const speed=mix(360,cloudSpeed,smooth(burst*1.6));
      advanceGas(released,3.4,walls,dt*speed);
    }
    if(time>30 && time<37) plot.advance(dt*(16+220*heat**2));
    if(bars){
      ctx.globalAlpha=bars*(1-smooth(burst*5));
      plot.outline(ctx,melt,tint);
      ctx.globalAlpha=bars*(1-smooth(time-30));
      ctx.fillStyle=style.color;
      ctx.font='14px sans-serif';
      ctx.textAlign='center';
      for(const k of [-1,0,1]) ctx.fillText((plot.mean+k*plot.span).toFixed(2),310+270*k,269);
    }
    plot.pts.forEach((p,i)=>{
      // Rotate upward deviations to the right, then let each bin fill bottom first.
      const offset=center-future(i,crest);
      let u=mix(position(crest),310,turn)+Math.sin(angle)*mix(offset,p.raw-310,turn);
      let v=mix(center,32,turn)-Math.cos(angle)*offset;
      const age=time-23.15-p.delay;
      if(age>0){
        const flight=clamp(age/.86);
        u=mix(p.raw,p.cx,smooth(flight));
        v=mix(32,p.cy,flight*flight)-4*p.lift*flight*(1-flight);
        const bounce=clamp((age-.86)/.22);
        v-=12*bounce*(1-bounce);
      }
      u=mix(u,p.x,melt);v=mix(v,p.y,melt);
      if(released) ({x:u,y:v}=released[i]);
      const cool=smooth(burst*1.6);
      dot(u,v,mix(plot.radius,3.4,cool),tint,box*mix(.86,.5,cool));
    });
  }
  ctx.globalAlpha = 1;
}

function tick(now) {
  const dt=previous==null?0:Math.min(.1,(now-previous)/1000);
  // Slow the clock on low frame rates so every resample gets a frame.
  time+=time>=6-dt && time<14 ? Math.min(dt,drawDuration*.999) : dt;
  previous = now;
  if (time>=duration) { time -= duration; experiment(); }
  render(dt);
  frame = requestAnimationFrame(tick);
}
function playback() {
  cancelAnimationFrame(frame);
  previous = null;
  pause.textContent = playing ? 'Pause' : 'Play';
  if (playing && !document.hidden) frame = requestAnimationFrame(tick);
}
pause.onclick = () => { playing = !playing; playback(); };
inject.onclick = () => {
  level = (level+1)%levels.length;
  refit();
  if (time<5.6 || time>=37) time = 6;
  render();
};
reduced.onchange = () => { if (reduced.matches) { playing = false; playback(); } };
document.addEventListener('visibilitychange',playback);
experiment();
render();
playback();
