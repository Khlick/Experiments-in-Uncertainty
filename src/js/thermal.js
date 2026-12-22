import {showMath} from './math.js';
import './expand.js';
import {playback} from './playback.js';
import {line,path,label,grid,dot,teal,orange} from './plot.js';
import {trajectory,exact,diffusion,centerExact} from './thermal-model.js';

const get=id=>document.getElementById(id);
const number=id=>Number(get(id).value);
const fmt=x=>Number(x.toPrecision(5));
function results(id,items){
  get(id).innerHTML=items.map(([key,value])=>'<div>'+key+'<strong>'+value+'</strong></div>').join('');
}
function graph(svg,end,curves,points,min=20,max=100){
  const low=Math.min(min,...points.map(p=>p[1])),high=Math.max(max,...points.map(p=>p[1]));
  const x=t=>62+400*t/end,y=T=>248-208*(T-low)/(high-low);
  let ink=label(62,21,'Temperature (°C)','start')+label(260,297,'Time (s)');
  for(const T of grid(low,high,4)) ink+=line(62,y(T),462,y(T),'var(--grid)')+label(54,y(T)+5,Number(T.toFixed(1)),'end');
  for(const t of grid(0,end,end===60?6:4)) ink+=label(x(t),271,t);
  ink+=line(62,y(20),462,y(20),'currentColor','4 4');
  for(const [data,color] of curves) ink+=path(data.map(([t,T])=>[x(t),y(T)]),color);
  ink+=points.map(([t,T])=>dot(x(t),y(T),points.length>50?2:3.5,orange)).join('');
  const [t,T]=points.at(-1);
  if(curves[0][1]===teal){
    const ref=svg.id==='history'?centerExact(t,number('dim')):exact(t);
    ink+=line(x(t),y(ref),x(t),y(T),'currentColor','3 3')+dot(x(t),y(ref),4,teal);
    if(end===60 && t>0){
      const right=t<=36;
      const tx=x(t)+(right?10:-10);
      const anchor=right?'start':'end';
      if(Math.abs(y(ref)-y(T))>31 && right && T<ref){
        ink+=label(tx,y(ref)-6,'Exact '+fmt(ref)+'°',anchor)+label(tx,y(T)-6,'Step '+fmt(T)+'°',anchor);
      }else{
        ink+=label(tx,Math.max(35,Math.min(y(ref),y(T))-14),'At '+fmt(t)+' s',anchor);
      }
    }
  }
  svg.innerHTML=ink+dot(x(t),y(T),6,orange);
}
function cooling(id,adaptive){
  let rows,method,shownTime;
  const reset=playback(id,i=>{
    const {t,T,h,retries,calls}=rows[i];
    const pts=rows.slice(0,i+1).map(p=>[p.t,p.T]);
    const curves=[[grid(0,60,180).map(t=>[t,exact(t)]),teal],[pts,orange]];
    graph(get(id+'Plot'),60,curves,pts);
    shownTime=t;
    const note=get(id+'Note');
    if(!i) note.textContent='Start at 100 °C. Choose Next to advance the clock once.';
    else{
      const before=rows[i-1].T;
      const average=(T-before)/h;
      const heading='<strong>'+fmt(t-h)+' → '+fmt(t)+' s</strong> · ';
      if(adaptive){
        note.innerHTML=heading+'Keep the two-half-step result when the estimated error is small enough.'+
          rows[i].trials.map(({h,coarse,next,error},j)=>
          '<div>'+h+' s trial · one step '+fmt(coarse)+' °C · two halves '+fmt(next)+' °C · gap ÷ 15 ≈ '+fmt(error)+' °C · <strong>'+
          (j<retries?'Too large, halve the step':'Accepted')+'</strong></div>').join('');
      }else{
        const k1=(20-before)/10,mid=before+h*k1/2,k2=(20-mid)/10;
        const k3=(20-before-h*k2/2)/10,k4=(20-before-h*k3)/10;
        const rule=method==='Euler'?'Use the starting slope (20 − '+fmt(before)+') / 10.':
          method==='Midpoint'?'Predict '+fmt(mid)+' °C halfway through. Use its slope (20 − '+fmt(mid)+') / 10.':
          'Weight the four slopes '+[k1,k2,k3,k4].map(fmt).join(', ')+' in the ratio 1 : 2 : 2 : 1.';
        note.innerHTML=heading+rule+'<div>New temperature ≈ '+fmt(before)+' °C + '+h+' s × ('+fmt(average)+' °C/s) = <strong>'+fmt(T)+' °C</strong></div>';
      }
      if(!adaptive) showMath(note.lastElementChild,note.lastElementChild.textContent);
      note.innerHTML+='<div>At '+fmt(t)+' s the orange estimate is '+(Math.abs(T-exact(t))<1e-9?'within 10⁻⁹ °C of':fmt(Math.abs(T-exact(t)))+' °C '+(T>exact(t)?'above':'below'))+' the teal solution.</div>';
    }
    results(id+'Stats',[['Computed',fmt(T)+' °C'],['Exact',fmt(exact(t))+' °C'],['Absolute error',fmt(Math.abs(T-exact(t)))+' °C'],['Slope evaluations',calls]]);
  });
  function update(){
    method=adaptive?'RK4':get('method').value;
    const h=adaptive?20:number('stepSize');
    const tol=adaptive?10**number('tol'):0;
    get(id+'Value').value=adaptive?fmt(tol)+' °C':h+' s';
    rows=trajectory(h,method,tol);
    if(!adaptive){
      const z=h/10;
      const g=1-z+(method==='Euler'?0:z*z/2)+(method==='RK4'?-(z**3)/6+z**4/24:0);
      get('gain').textContent='Each full step multiplies the gap from 20 °C by '+fmt(g)+'. '+
        (Math.abs(g)>1?'The model cools, but the numerical gap grows.':Math.abs(g)===1?'The gap never shrinks.':g<0?'The estimate crosses room temperature with each step.':g===0?'The solver reaches room temperature in one step. The part is still warmer.':'The predicted gap shrinks.');
    }
    const index=shownTime==null?1:rows.findIndex(row=>row.t>=shownTime);
    reset(rows.length-1,index);
  }
  for(const control of get(id).querySelectorAll('.panel input,.panel select')) control.oninput=update;
  update();
}
function spatial(){
  let data,n,d,dt,noise;
  const reset=playback('mesh',i=>{
    const {frames,center,r,steps}=data,u=frames[i],w=n+1;
    const temp=20+u[center];
    const size=210/w;
    let ink='';
    u.forEach((v,k)=>{
      const x=30+(k%w)*size,y=d===1?103:30+Math.floor(k/w)*size;
      const fill=v<0?'#8561dc':v>80.11?'#d03653':'hsl('+(202-178*v/80)+' 78% 49%)';
      ink+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+(d===1?64:size)+'" fill="'+fill+'" stroke="var(--paper)" stroke-width=".6"/>';
    });
    ink+=dot(135,135,3,'white')+label(135,17,'Center '+fmt(temp)+' °C')+label(135,261,'0 to 8 cm');
    get('field').innerHTML=ink;
    const pts=frames.slice(0,i+1).map((a,j)=>[j*dt,20+a[center]]);
    const curves=noise?[]:[[grid(0,4,100).map(t=>[t,centerExact(t,d)]),teal]];
    graph(get('history'),4,[...curves,[pts,orange]],pts);
    const safe=2*d*r<=1+1e-12;
    get('meshNote').textContent=(i<steps && i===frames.length-1?'Stopped early · excess exceeded 400 °C. ':'')+
      (safe?'Within the averaging limit. ':'Outside the averaging limit. ')+
      (noise?'Small alternating changes seed a short wave.':'Teal tracks the exact center temperature for the smooth start.');
    if(i){
      const prev=frames[i-1],offsets=d===1?[-1,1]:[-1,1,-w,w];
      const neighbors=offsets.map(k=>20+prev[center+k]);
      get('meshNote').innerHTML+='<div><strong>White center node · '+fmt((i-1)*dt)+' → '+fmt(i*dt)+' s</strong></div>'+
        '<div>Old center × its weight + neighbors × r</div><div>'+fmt(prev[center]+20)+' × ('+fmt(1-2*d*r)+') + ('+neighbors.map(fmt).join(' + ')+') × '+fmt(r)+' ≈ <strong>'+fmt(temp)+' °C</strong></div>';
      const equation=get('meshNote').lastElementChild;
      showMath(equation,equation.textContent);
    }
    results('meshStats',[['Time',fmt(i*dt)+' s'],['Spacing',fmt(8/n)+' cm'],['r',fmt(r)],['Center weight',fmt(1-2*d*r)],['Center error',noise?'—':fmt(Math.abs(temp-centerExact(i*dt,d)))+' °C']]);
  });
  function update(){
    n=number('cells');d=number('dim');dt=number('dt');noise=get('noise').checked;
    get('count').value=n+' intervals';
    data=diffusion(n,d,dt,noise);
    reset(data.frames.length-1,1);
  }
  for(const control of get('mesh').querySelectorAll('.panel input,.panel select')) control.oninput=update;
  update();
}
if(get('fixed')){
  cooling('fixed',false);
  cooling('adaptive',true);
}else spatial();
