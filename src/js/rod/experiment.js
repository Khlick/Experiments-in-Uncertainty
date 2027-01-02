import '../expand.js';
import {photonGuide,guideIndex,guidePosition,guideOffset} from './cascade.js';
import {discState} from './disc-state.js';
import {dark} from './physiology.js';
import {field,summarize,rodCount} from './field.js';
import {comparison,familyCounts,levels,keepTrace} from './flash-family.js';
import {recoveryTime} from './trial.js';

let patch,selected=7,busy=false,autoTimer;
const root=document.getElementById('phototransduction');
const $=id=>root.querySelector('#'+id);
const shortcuts=root.querySelectorAll('[data-rod-view]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function centerViewer(){
  const control=scene?$('stage'):$('scrub');
  control.focus({preventScroll:true});
  const target=$('rodViewer').offsetHeight>innerHeight?$('stage'):$('rodViewer');
  target.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
}
for(const button of shortcuts){
  button.onclick=()=>{
    if(busy)return;
    const name=button.dataset.rodView;
    if(name==='replay'){
      if(scene)view('whole');
      $('replay').click();
    }else if(scene)view(name);
    centerViewer();
  };
}
function openChecks(){
  if(location.hash==='#checks')$('checks').open=true;
}
openChecks();
window.addEventListener('hashchange',openChecks);
document.querySelector('a[href="#checks"]').addEventListener('click',()=>{
  $('checks').open=true;
});

let scene,trace,finish,ready,channels,frame,anim,last,elapsed,preview=true;
let peakDrive=0,atlas=false,guide=[],position=null,previousStep,walkReady=false,walkLoading;
const guided=()=>!atlas&&$('focus').value==='photon';
const X=t=>46+396*(t+.4)/(finish+.4);
const line=(x,y,u,v,c='#34465b')=>'<path stroke="'+c+'" d="M'+x+' '+y+'L'+u+' '+v+'"/>';
const text=(x,y,s,anchor='start',cls='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" class="'+cls+'">'+s+'</text>';

const kept=[];
const inks=['#ffcd7d','#93d4ff','#fc92ad','#c9ee79','#d6a6ff','#f6ead6'];
const percent=v=>Math.round(v*100)+'%';
$('comparison').innerHTML=comparison.map(([mean,measured,model])=>
  '<tr><th scope="row">'+mean+'</th><td>'+percent(measured)+'</td><td>'+percent(model)+'</td></tr>').join('');
const targeted=()=>$('stim').value==='one';
function strengthLabel(){
  const exact=targeted();
  $('strength').max=levels.length-1;
  $('strength').min=exact?levels.indexOf(1):0;
  $('exactLabel').hidden=!exact;
  const n=levels[+$('strength').value];
  $('strengthText').textContent=exact?'':n+' R* / rod';
  $('strength').setAttribute('aria-valuetext',exact?$('exact').value+' captures':n+' mean captures per rod');
}
let fieldIndex=levels.indexOf(.3);
$('stim').onchange=()=>{
  strengthLabel();
  if(targeted())$('exact').onchange();
  else {$('strength').value=fieldIndex;strengthLabel()}
};
$('strength').oninput=()=>{
  if(targeted())$('exact').value=levels[+$('strength').value];
  else fieldIndex=+$('strength').value;
  strengthLabel();
};
$('exact').onchange=()=>{
  const n=Math.max(1,Math.min(300,Math.round(+$('exact').value)));
  $('exact').value=n;
  $('strength').value=levels.reduce((best,v,i)=>Math.abs(v-n)<Math.abs(levels[best]-n)?i:best,0);
  strengthLabel();
};
$('strength').value=fieldIndex;
strengthLabel();

function active(row){
  return row.options===patch.options&&row.index===selected;
}
function drawLegend(){
  $('legend').hidden=$('clear').hidden=!kept.length;
  $('pin').disabled=busy||kept.some(active);
  $('legend').replaceChildren('Captures');
  kept.forEach((row,i)=>{
    const b=document.createElement('button');
    b.textContent=row.count;
    b.title='Rod '+(row.index+1)+' · '+row.count+' captures · inspect at current time';
    b.setAttribute('aria-pressed',String(active(row)));
    b.style.color=active(row)?'#fff':inks[i];
    b.onclick=()=>{if(!busy&&!active(row))run(false,row)};
    $('legend').append(b);
  });
}
function redraw(){drawLegend();plot();update()}
$('pin').onclick=()=>{
  if(busy||kept.some(active))return;
  if(kept.length>=5)kept.splice(0,kept.length-4);
  kept.push(keepTrace(patch,selected,trace));
  redraw();
};
$('clear').onclick=()=>{kept.length=0;redraw()};
$('family').onclick=()=>{
  if(busy)return;
  stop();
  $('variant').value='control';
  if(scene)view('whole');
  kept.length=0;
  const seed=717;
  for(const count of familyCounts){
    const trial=field({mean:0,seed,isolated:selected,count});
    const record=trial.select(selected,2,true);
    kept.push(keepTrace(trial,selected,record));
  }
  centerViewer();
  run(false,kept.at(-1),120);
};

function plot(){
  const a=trace.frames;
  const variant=patch.options.variant;
  const control=variant==='control'?[]:field({...patch.options,variant:'control'}).select(selected,finish,true).frames;
  $('contrast').textContent=control.length?
    'Dashed · same flash in control  /  Solid · '+(variant==='flat'?'fixed basal synthesis':'2× α-Transducin lifetime'):
    'Same captures and receptor lifetimes across conditions';
  const all=[...a,...control,...kept.flatMap(r=>r.frames)];
  const low=Math.min(-44,Math.floor(Math.min(...all.map(f=>f.voltage))));
  const high=Math.max(1,Math.ceil(Math.max(...all.map(f=>f.suppression))));
  channels=[['suppression','Inward current suppressed','pA',0,high,'#91e4cf'],
    ['voltage','Membrane potential','mV',low,-40,'#bfabff'],
    ['rate','Expected release','vesicles/s',0,12,'#f3ba78']];
  let markup=text(X(0),15,'Flash','middle')+line(X(0),19,X(0),24,'#f5ca72');
  channels.forEach(([key,title,unit,min,max,color],i)=>{
    const y=v=>116+104*i-66*(v-min)/(max-min);
    markup+=line(X(0),50+104*i,X(0),116+104*i,'#f5ca72')+text(5,39+104*i,title,'start','heading');
    for(const tick of [min,(min+max)/2,max])
      markup+=line(46,y(tick),442,y(tick))+text(39,y(tick)+5,tick,'end');
    if(control.length)markup+='<polyline stroke-width="2" stroke-dasharray="5 4" stroke="#e5edf9" fill="none" points="'+
      control.filter(f=>f.time<=finish).map(f=>X(f.time)+','+y(f[key])).join(' ')+'"/>';
    if(i<2)kept.forEach((row,j)=>{
      if(active(row))return;
      markup+='<polyline stroke-width="1.5" stroke-dasharray="5 2" stroke="'+inks[j]+'" fill="none" points="'+
        row.frames.filter(f=>f.time<=finish).map(f=>X(f.time)+','+y(f[key])).join(' ')+'"/>';
    });
    markup+='<polyline stroke-width="2.6" stroke="'+color+'" fill="none" points="'+
      a.filter(f=>f.time<=finish).map(f=>X(f.time)+','+y(f[key])).join(' ')+'"/>';
  });
  for(const b of trace.bursts)if(b.time<=finish)markup+=line(X(b.time),328,X(b.time),338,'#f3ba78');
  for(let t=0;t<finish*1000-125;t+=finish>2?1000:500)markup+=text(X(t/1000),355,t,'middle');
  $('plots').innerHTML=markup+text(453,355,'Time (ms)','end')+'<g id="cursor"></g>';
}
function update(){
  const index=Math.round((+$('scrub').value+400)/5);
  frame=trace.frames[index];
  const x=X(frame.time);
  $('clock').value=Math.round(frame.time*1000)+' ms';
  $('scrub').setAttribute('aria-valuetext',$('clock').value);
  $('traceReading').textContent=$('clock').value+' · '+channels.map(([key,label,unit])=>
    label+' '+frame[key].toFixed(2)+' '+unit).join(' · ');
  $('cursor').innerHTML=channels.map(([key,,unit,min,max,color],i)=>{
    const y=116+104*i-66*(frame[key]-min)/(max-min);
    return line(x,50+104*i,x,116+104*i,'#e5ecfa')+
      '<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+color+'"/>'+
      text(450,39+104*i,frame[key].toFixed(2)+' '+unit,'end','value');
  }).join('');
  const t=frame.time,n=trace.captures.length;
  const capture=n?' · Disc '+(trace.captures[+$('event').value].disc+1):'';
  const identity='Rod '+(selected+1)+' · '+n+' capture'+(n===1?'':'s')+capture;
  if($('count').textContent!==identity)$('count').textContent=identity;
  const state=t<0?'Dark baseline':!n?'No capture':t>=ready?'Recovered':Math.abs(t-trace.peak)<.003?'Peak suppression':t<trace.peak?'Current falling':'Recovering';
  if($('state').textContent!==state)$('state').textContent=state;
  $('flash').disabled=busy||guided()&&!walkReady||Boolean(anim)&&t<patch.ready;
  $('play').disabled=$('replay').disabled=busy||guided()&&(!walkReady||!n);
  $('packets').textContent='Release packets so far · '+trace.bursts.filter(b=>b.time<=t).length+'. Each gold tick represents 17 vesicles.';
  const local=discState(frame,trace,+$('event').value);
  if(!$('molecular').hidden)molecular(local);
  const step=guided()?guideFrame(local):null;
  scene?.show(frame,trace,patch,selected,local,step,step?(position??guideOffset(guide,frame.time)):0);
}
const titles={dark:'Dark',capture:'Photon',exchange:'Exchange',kinase:'GRK1',arrestin:'Arrestin',
  enzyme:'PDE6',channel:'CNG',current:'Current',feedback:'Ca²⁺ feedback',gtp:'RGS9',reopen:'Reopening',restored:'Recovery'};
function rebuildGuide(){
  position=null;previousStep=null;
  const event=+$('event').value;
  guide=photonGuide(trace,event);
  peakDrive=Math.max(0,...trace.frames.map(f=>{
    const e=f.cascade[event];
    return e?e.double+.15*e.single:0;
  }));
  $('steps').replaceChildren(...guide.map((entry,i)=>{
    const button=document.createElement('button');
    button.textContent=titles[entry.key];
    button.title=entry.title+' · '+Math.round(entry.time*1000)+' ms';
    button.onclick=()=>{if(!busy){stop();preview=false;position=i;$('scrub').value=entry.time*1000;update()}};
    return button;
  }));
}
function guideFrame(s){
  const multiple=trace.captures.length>1;
  const entry=guide[position===null?guideIndex(guide,frame.time):Math.min(guide.length-1,Math.floor(position))];
  $('context').hidden=!['feedback','gtp'].includes(entry?.key);
  $('guideProgress').hidden=!entry;
  $('guideProgress').firstElementChild.style.transform='scaleX('+Math.min(1,(position??guideIndex(guide,frame.time))/Math.max(1,guide.length))+')';
  $('caption').hidden=!entry;
  $('miss').hidden=Boolean(entry);
  $('activity').hidden=!entry;
  $('drive').value=peakDrive?(s.double+.15*s.single)/peakDrive:0;
  $('flux').value=s.conductance;
  $('inAtlas').hidden=!entry;
  $('scope').textContent=entry?'Disc '+(s.disc+1)+' · '+(multiple?'One capture highlighted. All '+trace.captures.length+' contribute to the traces.':'Single capture'):'No capture in this rod';
  if(!entry){
    $('stepTitle').textContent='This rod missed the flash';
    $('stepBody').textContent='Choose a responding rod or use New photon to start a separate trial with one guaranteed absorption.';
    $('guideTime').textContent='Dark baseline';
    $('values').textContent='';
    return;
  }
  if(previousStep!==entry){
    previousStep=entry;
    [...$('steps').children].forEach((b,i)=>b.setAttribute('aria-current',String(guide[i]===entry)));
    $('stepTitle').textContent=entry.title;
    $('stepBody').textContent=entry.key==='feedback'&&patch.options.variant==='flat'?
      'Calcium still falls. Without GCAP feedback, cyclase continues making cGMP at its dark rate. The close-up shows the missing sensor for comparison.':entry.key==='feedback'?
      'GCAP1 is shown with calcium bound. As calcium falls, Mg²⁺-bound GCAP stimulates RetGC. Watch cyan cGMP emerge while PDE6 still breaks it down. Compare the two rod-wide rates.':
      entry.key==='gtp'?'RGS9 speeds up GTP hydrolysis by transducin α. Watch phosphate leave and α return to βγ. PDE6 γ restores inhibition. The close-up shows a transition-state mimic.':entry.body;
  }
  const id=entry.id.startsWith('7rh')?(s.pores[1]?'7rhh':'7rh9'):entry.id;
  if($('caption').dataset.structure!==id||$('caption').dataset.step!==entry.key){
    $('caption').dataset.structure=id;
    $('caption').dataset.step=entry.key;
    $('caption').title=catalog.models[id][0]+' · PDB '+id.toUpperCase();
    $('inAtlas').textContent='Inspect '+catalog.labels[id][0]+' in atlas';
    $('caption').textContent=titles[entry.key];
  }
  $('guideTime').textContent='Expanded replay · '+(frame.time<0?'Before absorption':s.active?'R* active':'R* off')+' · '+Math.round(frame.time*1000)+' ms';
  $('values').textContent='Bound α-Transducin (expected) '+s.bound.toFixed(2)+' · Local cGMP '+s.c.toFixed(2)+' µM · Ca²⁺ '+Math.round(s.calcium)+' nM · CNG '+(100*s.conductance).toFixed(1)+'% of dark · Example pores '+s.pores.map(open=>open?'open':'closed').join(', ');
  return id===entry.id?entry:{...entry,id};
}
async function enterGuide(travel){
  if(!walkReady){
    $('flash').disabled=true;
    $('guideStatus').textContent='Loading structures…';
    $('play').disabled=$('replay').disabled=true;
    try{
      walkLoading??=scene.prepareWalk();
      await walkLoading;
      walkReady=true;
    }catch(error){
      walkLoading=null;console.error(error);
      if(guided())$('guideStatus').textContent='Structures unavailable. Reopen the guide to retry.';
      return;
    }
  }
  if(!guided())return;
  $('guideStatus').textContent='';
  $('auto').disabled=false;
  update();scene.focus('photon',travel);
}
function playGuide(restart=false){
  if(!guide.length||!walkReady||busy)return;
  if(restart||position>=guide.length||frame.time>=finish)position=0;
  if(position===null)position=guideOffset(guide,frame.time);
  preview=false;
  $('play').textContent='Pause';
  $('flash').disabled=true;
  last=performance.now();
  function tick(now){
    const recoveryShot=['feedback','gtp'].includes(guide[Math.floor(position)]?.key);
    position+=Math.max(0,Math.min(150,now-last))*Number($('pace').value)/(recoveryShot?6800:3400);
    last=now;
    position=Math.min(guide.length,position);
    const point=guidePosition(guide,position);
    const previous=$('scrub').value;
    const next=guide[point.i+1];
    // Keep the last pre-transition frame until its landmark is reached.
    const ms=Math.round(point.time*200)*5;
    $('scrub').value=next&&next.time>guide[point.i].time?Math.min(ms,Math.round(next.time*1000)-5):ms;
    anim=requestAnimationFrame(tick);
    if(previous===$('scrub').value&&guide[point.i]===previousStep){
      $('guideProgress').firstElementChild.style.transform='scaleX('+position/guide.length+')';
      scene.advance(position);
    }else update();
    if(position>=guide.length)complete();
  }
  anim=requestAnimationFrame(tick);
}
function molecular(s){
  const t=frame.time;
  const x=disc=>34+182*(disc+.5)/720;
  const y=c=>93-60*c/dark.cGMP;
  const profile=Array.from(frame.cGMP,(c,i)=>(34+182*(i+.5)/frame.cGMP.length)+','+y(c)).join(' ');
  const marks=t<0?'':trace.captures.map(({disc})=>'M'+x(disc)+' 20v8').join('');
  const site=x(s.disc);
  $('field').innerHTML='<g fill="#dbe7f5" font-size="11">'+text(34,12,'Free cGMP · % of dark')+
    text(29,37,'100','end')+text(29,67,'50','end')+text(29,97,'0','end')+
    text(34,111,'Base')+text(216,111,'Tip','end')+
    line(34,33,216,33)+line(34,63,216,63)+line(34,93,216,93)+
    '<path d="'+marks+'" stroke="#ffbe79" stroke-width="1.2" opacity=".8"/>'+
    '<polygon points="34,93 34,'+y(frame.cGMP[0])+' '+profile+' 216,'+y(frame.cGMP.at(-1))+' 216,93" fill="#55dffc" opacity=".16"/>'+
    '<polyline fill="none" stroke="#81eaff" stroke-width="2" points="'+profile+'"/>'+
    line(site,20,site,93,'#ffd15a')+'<circle cx="'+site+'" cy="'+y(s.c)+'" r="3" fill="#ffd15a"/></g>';
  const pairs=Math.round(s.double),occupied=Math.round(s.single+s.double);
  const sites=Array.from({length:12},(_,i)=>'<i class="'+(i<pairs?'paired':i<occupied?'bound':'')+'"></i>').join('');
  $('metrics').innerHTML='Disc '+(s.disc+1)+' of 720 · '+(s.hit?'capture site':'reference slice')+
    '<div id="pool" role="img" aria-label="'+occupied+' occupied PDE6, including '+pairs+' doubly occupied">'+sites+'</div>'+
    'Selected R* · PDE6 with 1 Gtα '+s.single.toFixed(1)+' &nbsp; 2 Gtα '+s.double.toFixed(1)+
    '<br>cGMP · '+s.c.toFixed(2)+' µM &nbsp; Ca²⁺ · '+s.calcium.toFixed(0)+' nM'+
    '<br>CNG conductance · '+(100*s.conductance).toFixed(1)+'% of dark';
  $('explain').textContent=!s.hit?'This rod missed the flash. Its channels continue to carry dark current.':
    t<0?'In darkness, α holds GDP and associates with the βγ pair. Free cGMP keeps a fraction of the channels open.':
    s.active?'The amber ring marks active R*. Watch α separate from βγ as it exchanges GDP for GTP. Activated α can bind PDE6.':
    t>=ready?'cGMP and current have recovered. GDP-bound α can rejoin βγ.':
    Math.abs(t-trace.peak)<.002?'The whole rod has lost the most inward current. Compare the local channel conductance with the total current reduction.':
    t<trace.peak?'The selected R* has switched off. PDE6 still breaks down free cGMP. When cGMP leaves a channel, a replacement is now less likely to bind.':
    'As transducin switches off, PDE6 activity subsides. Lower calcium promotes cGMP synthesis, helping channels reopen.';
}
function jump(t){
  if(busy)return;
  stop();position=null;preview=false;$('scrub').value=t*1000;update();
}
$('before').onclick=()=>jump(-.15);
$('absorb').onclick=()=>jump(0);
$('low').onclick=()=>{
  const {bin}=discState(frame,trace,+$('event').value);
  jump(trace.frames.reduce((a,b)=>a.cGMP[bin]<=b.cGMP[bin]?a:b).time);
};
$('peak').onclick=()=>jump(trace.peak);
$('recover').onclick=()=>jump(Math.min(finish,ready));
$('effector').onclick=()=>{
  const score=f=>{
    const e=f.cascade[+$('event').value];
    return .15*e.single+e.double;
  };
  jump(trace.frames.reduce((a,b)=>score(a)>=score(b)?a:b).time);
};
$('event').onchange=()=>{stop();preview=false;rebuildGuide();update()};
$('zoomDisc').onclick=()=>view('discs');
function stop(keepAuto=false){
  clearTimeout(autoTimer);
  if(!keepAuto)$('auto').checked=false;
  cancelAnimationFrame(anim);anim=null;$('play').textContent='Play';$('flash').disabled=busy;
}
function complete(){
  stop(true);
  if(!$('auto').checked)return;
  if(frame.time<patch.ready||document.hidden||atlas){
    $('auto').checked=false;
    return;
  }
  autoTimer=setTimeout(()=>{
    if($('auto').checked&&!document.hidden&&!atlas&&!busy&&!anim)run();
  },1200+Math.random()*2000);
}
$('auto').onchange=()=>{
  clearTimeout(autoTimer);
  if(!$('auto').checked||busy||anim)return;
  if(frame.time>=finish)complete();
  else if(guided()&&!guide.length)run();
  else play();
};
function play(){
  clearTimeout(autoTimer);
  if(guided())return playGuide();
  position=null;
  if(preview){$('scrub').value=-400;update()}
  preview=false;
  last=performance.now();elapsed=+$('scrub').value;
  if(elapsed>=finish*1000)elapsed=-400;
  $('play').textContent='Pause';
  function tick(now){
    elapsed+=(now-last)*Number($('speed').value);last=now;
    const prev=$('scrub').value;
    $('scrub').value=elapsed;
    if(prev!==$('scrub').value)update();
    if(elapsed>=finish*1000)complete();else anim=requestAnimationFrame(tick);
  }
  anim=requestAnimationFrame(tick);
  $('flash').disabled=elapsed<patch.ready*1000;
}
function prepare(options,next){
  return new Promise(resolve=>{
    let worker;
    try{worker=new Worker(new URL('./field-worker.js',import.meta.url),{type:'module'})}
    catch{return resolve(summarize(next))}
    worker.onmessage=e=>{worker.terminate();resolve(e.data)};
    worker.onerror=()=>{worker.terminate();resolve(summarize(next))};
    worker.postMessage(options);
  });
}
function pick(i,zoom=false,newTrial=false){
  if(busy)return;
  stop(newTrial);
  if(!newTrial&&i===selected){
    if(zoom)follow();
    return;
  }
  if(i!==selected)preview=false;
  selected=i;
  $('rod').value=i;
  trace=patch.select(i,finish);
  ready=recoveryTime(trace)??Infinity;
  trace.peak=trace.frames.reduce((a,b)=>a.suppression>b.suppression?a:b).time;
  const n=trace.captures.length;
  $('event').replaceChildren(...trace.captures.map(({disc},i)=>new Option((i+1)+' · Disc '+(disc+1),i)));
  $('choose').hidden=n<2||atlas;
  for(const id of ['absorb','effector','low','peak','recover'])$(id).disabled=!n;
  $('zoomDisc').disabled=false;
  if($('focus').value==='discs')$('hint').textContent=n?'Double-click rhodopsin to follow the photon':'Drag to rotate · Scroll or pinch to zoom';
  if(['whole','stack'].includes($('focus').value))
    $('hint').textContent=n?'Double-click a hit disc · Drag to rotate':'Drag to rotate · Scroll or pinch to zoom';
  rebuildGuide();redraw();
  if(zoom)follow();
}
async function run(first=false,recall=null,ms=+$('scrub').value){
  if(busy)return;
  stop(!recall);busy=true;
  for(const button of shortcuts)button.disabled=true;
  const exact=guided()||targeted();
  const options=recall?.options??{seed:first?450:Math.floor(Math.random()*2**32),
    mean:exact?0:levels[+$('strength').value],isolated:exact?selected:null,
    count:guided()?1:Math.min(300,Math.max(1,Math.round(+$('exact').value)))};
  if(recall){
    $('stim').value=options.isolated===null?'field':'one';
    if(targeted())$('exact').value=options.count;
    else fieldIndex=levels.indexOf(options.mean);
    $('stim').onchange();
  }
  $('family').disabled=$('event').disabled=$('focus').disabled=$('pin').disabled=$('clear').disabled=true;
  $('zoomDisc').disabled=true;
  $('summary').textContent='Computing the flash…';
  for(const id of ['flash','rod','play','replay','scrub','follow'])$(id).disabled=true;
  options.variant??=$('variant').value;
  $('variant').value=options.variant;
  $('variant').disabled=true;
  const next=field(options);
  Object.assign(next,await prepare(options,next));
  patch=next;finish=patch.finish;
  $('variant').disabled=false;
  busy=false;
  $('family').disabled=first;
  if(!first)for(const button of shortcuts)button.disabled=!scene&&button.dataset.rodView!=='replay';
  $('event').disabled=$('focus').disabled=$('clear').disabled=false;
  for(const id of ['flash','rod','play','replay','scrub','follow'])$(id).disabled=false;
  $('summary').textContent=patch.captures+(patch.captures===1?' capture · ':' captures · ')+patch.responding+' of '+rodCount+' rods hit · '+
    (options.isolated!==null?'Targeted rod '+(options.isolated+1):'Mean '+options.mean+' R* per rod');
  $('rod').replaceChildren();
  for(const hit of [true,false]){
    const group=document.createElement('optgroup');
    group.label=hit?'Responding':'Silent';
    patch.rods.forEach((d,i)=>{
      if(Boolean(d.length)===hit)group.append(new Option((i+1)+' · '+(d.length?d.length+' R*':'silent'),i));
    });
    if(group.children.length)$('rod').append(group);
  }
  preview=first;
  $('scrub').max=finish*1000;
  $('scrub').value=recall?ms:-400;
  // Keep the curated opening trace. Subsequent field flashes follow the first hit.
  const firstHit=patch.rods.findIndex(discs=>discs.length>0);
  pick(recall?.index??(first||options.isolated!==null||firstHit<0?selected:firstHit),false,true);
  if(recall)return;
  if(first){$('scrub').value=Math.round(trace.peak*1000);update()}
  else if(!atlas&&!document.hidden&&!suspended&&!graphicsLost)play();
}
let catalog;
async function inspect(){
  if(!scene)return;
  const id=$('structure').value,panel=$('structureInfo');
  const integral=id==='context'||id.startsWith('7rh')||['1f88','3pxo','6oy9','7mt8','5w0p'].includes(id);
  $('membraneLabel').hidden=!integral;
  panel.textContent='Loading coordinates…';
  const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+title+'</a>';
  try{
    const rows=await scene.inspect(id,$('style').value,$('ligands').checked,$('membrane').checked);
    if(!rows)return;
    const {models,names,swatch}=catalog;
    const predicted=['q02846','o60721'].includes(id);
    function sourceFor(r){
      const code=r.id.toUpperCase();
      if(['q02846','o60721'].includes(r.id))return link('https://alphafold.ebi.ac.uk/entry/'+code,'AlphaFold DB · '+code)+
        ' · '+link('https://www.uniprot.org/uniprotkb/'+code+'/entry','UniProt topology')+
        ' · adapted under '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0');
      return link('https://www.rcsb.org/structure/'+code,'PDB '+code)+' · '+link('https://doi.org/'+r.doi,'Original study');
    }
    const sources=sourceFor(rows[0]);
    if(id==='context'){
      panel.innerHTML='<small>14 experimental structures · 2 predictions</small><h3>How big are these proteins?</h3>'+
        '<p>Compare dark rhodopsin with the complex it forms with transducin. Then look at PDE6 alone and with two activated α-transducin subunits. Which dimension changes most?</p>'+
        '<p>Select a name in the figure or use the Structure menu. Every model shares the same nanometer scale. Rows group related structures for comparison. They do not show where proteins sit in a rod.</p>'+
        '<details><summary>Size estimates and sources</summary><p>Lengths are approximate spans along the three displayed axes before rotation, rounded to 0.1 nm. Missing regions, the chosen orientation and surface smoothing affect the apparent size. The 4 nm membrane bands are schematic. Orientations use '+link('https://opm.phar.umich.edu/','OPM')+' where available.</p>'+
        rows.map(r=>'<p><button data-model="'+r.id+'">'+catalog.labels[r.id].join(' · ')+'</button><br>'+r.dimensions.join(' × ')+' nm<br>'+sourceFor(r)+'</p>').join('')+
        '<p>RetGC1 and NCKX1 are human AlphaFold DB v6 predictions. The RetGC1 cytoplasmic domain was reoriented for display. NCKX1 shows only the membrane core. See '+link('https://doi.org/10.1038/s41586-021-03819-2','Jumper et al. (2021)')+'.</p></details>';
      return;
    }
    const r=rows[0],[title,source,roles,note]=models[id];
    const family=[['1f88','3pxo','6oy9','7mt8','5w0p'],['6mzb','7jsn'],['7rh9','7rhh','7rhi'],['1fqj','2pbi']].find(group=>group.includes(id));
    const back='<button data-model="context">Compare all at scale</button>';
    const compare=family?'<p>Compare '+family.filter(k=>k!==id).map(k=>'<button data-model="'+k+'" title="'+models[k][0]+'">'+catalog.labels[k].join(' · ')+'</button>').join('')+'</p>':'';
    const parts=roles.split(' ');
    const key=[...new Set(parts)].map(k=>'<span><i style="background:'+swatch(k)+'"></i>'+names[k]+'</span>').join('');
    const segments=Object.entries(r.chains).map(([c,a],i)=>c+' · '+names[parts[i]]+' · '+a.count+' Cα · '+
      a.segments.map(([lo,hi])=>lo===hi?lo:lo+'–'+hi).join(', ')).join('<br>');
    const ligands=[...new Set(r.ligands)].map(x=>x+' × '+r.ligands.filter(y=>x===y).length).join(', ');
    panel.innerHTML='<small>'+source+(predicted?' · predicted': ' · '+r.resolution+' Å')+'</small><h3>'+title+'</h3>'+key+'<p>'+back+'</p>'+
      '<p>'+note+'</p>'+compare+'<p>Displayed extent<br><b>'+r.dimensions.join(' × ')+' nm</b> along the reference axes</p>'+
      (ligands?'<p>Selected ligands · '+ligands+'</p>':'')+
      '<p><small>'+(integral?'Cytoplasmic side down in the reset view. ':id==='1got'?'Estimated membrane side above. ':['6mzb','7jsn'].includes(id)?'Prenylated end toward the top. ':'Orientation arbitrary. ')+
      'All isolated structures reset to the same scale.</small></p>'+
      '<details><summary>Displayed backbone segments</summary><small>'+segments+'</small></details><p>'+sources+'</p>';
  }catch(e){console.error(e);panel.textContent='Could not read these coordinates. Choose another structure or reload.'}
}
$('structureInfo').onclick=e=>{
  if(!e.target.dataset.model)return;
  scene.focus('structures');
  $('structure').value=e.target.dataset.model;inspect();
};
for(const key of ['structure','style','ligands','membrane'])$(key).onchange=()=>{
  if(key==='structure')scene.focus('structures');
  inspect();
};
$('inspect').onclick=()=>view('photon');
$('inAtlas').onclick=()=>{
  if(previousStep){$('structure').value=$('caption').dataset.structure;view('structures')}
};
$('atlasTab').onclick=()=>{if(!atlas)view('structures')};
$('physTab').onclick=()=>{if(atlas)view($('focus').value)};
$('tabs').onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const target=$(e.key==='Home'||(atlas&&e.key!=='End')?'physTab':'atlasTab');
  target.focus();target.click();
};
function view(name,travel=true){
  stop();
  const wasAtlas=atlas;
  atlas=name==='structures';
  $('context').hidden=true;
  if(!atlas)$('focus').value=name;
  const photon=name==='photon';
  $('pane').parentElement.classList.toggle('guided',photon);
  for(const id of ['physTab','atlasTab']){
    const active=atlas===(id==='atlasTab');
    $(id).setAttribute('aria-selected',String(active));$(id).tabIndex=active?0:-1;
    if(active)$('pane').setAttribute('aria-labelledby',id);
  }
  $('focus').parentElement.hidden=atlas;
  $('guideStatus').textContent='';
  $('story').hidden=$('guideNote').hidden=$('paceLabel').hidden=!photon;
  $('speedLabel').hidden=$('stimLabel').hidden=photon;
  $('flash').textContent=photon?'New photon':'New flash';
  $('caption').hidden=$('miss').hidden=true;
  if(!wasAtlas&&travel)preview=false;
  $('auto').disabled=photon&&!walkReady;
  const tissue=name==='retina',detail=name==='discs',structural=name==='structures';
  $('structureTools').hidden=$('structureInfo').hidden=$('structureNote').hidden=!structural;
  $('retinaNote').hidden=!tissue;
  $('cellNote').hidden=structural||photon||tissue||detail;
  $('record').hidden=$('transport').hidden=$('rod').parentElement.hidden=structural;
  $('choose').hidden=structural||trace.captures.length<2;
  if(structural)stop();
  $('inspect').hidden=!['whole','discs'].includes(name);
  $('molecular').hidden=$('key').hidden=!detail;
  $('zoomDisc').hidden=!['whole','stack'].includes(name);
  if(detail)molecular(discState(frame,trace,+$('event').value));
  $('follow').hidden=!tissue;
  $('trueWidth').parentElement.hidden=name!=='whole';
  $('hint').textContent=detail&&trace.captures.length?'Double-click rhodopsin to follow the photon':tissue?'Select a rod · Double-click to follow · Drag to rotate':(name==='whole'||name==='stack')&&trace.captures.length?'Double-click a hit disc · Drag to rotate':'Drag to rotate · Scroll or pinch to zoom';
  if(photon)return enterGuide(travel);
  scene?.focus(name,travel);
  if(structural)inspect();
  else update();
}
function follow(){
  if($('focus').value==='retina')view('whole');
}
$('rod').onchange=()=>pick(Number($('rod').value));
$('follow').onclick=follow;
$('flash').onclick=()=>{
  if(!guided()&&targeted())$('exact').onchange();
  run();
};
$('stage').onkeydown=e=>{
  if(e.code!=='Space'||e.target!==$('stage')||atlas||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(!e.repeat)$('flash').click();
};
$('play').onclick=()=>anim?stop():play();
$('replay').onclick=()=>{stop();if(guided())return playGuide(true);$('scrub').value=-400;update();play()};
$('scrub').oninput=()=>{position=null;preview=false;stop();update()};
$('plots').onclick=e=>{
  if(busy)return;
  position=null;preview=false;stop();
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('plots').getScreenCTM().inverse());
  $('scrub').value=1000*((p.x-46)/396*(finish+.4)-.4);
  update();
};
$('focus').onchange=()=>view($('focus').value);
$('home').onclick=()=>scene?.focus(atlas?'structures':$('focus').value);
$('trueWidth').onchange=()=>scene?.proportions($('trueWidth').checked);
$('labels').onchange=()=>{$('stage').querySelector('svg').style.display=$('labels').checked?'':'none'};
// Pause explicitly so returning to a recording never advances its clock.
let suspended=false,graphicsLost=false;
function suspend(){
  stop();
  scene?.stopCamera();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
const visibility=new IntersectionObserver(([entry])=>{
  suspended=!entry.isIntersecting;
  if(suspended)suspend();
});
visibility.observe($('rodViewer'));

function monitorGraphics(canvas){
  canvas.addEventListener('webglcontextlost',()=>{
    graphicsLost=true;
    suspend();
    $('rodViewer').classList.add('lost');
    $('loading').textContent='3D paused. Your recording is saved while the graphics system reconnects.';
    $('rodFallback').hidden=false;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    graphicsLost=false;
    $('rodViewer').classList.remove('lost');
    $('rodFallback').hidden=true;
    if(!atlas)update();
  });
}

await run(true);
try{
  catalog=await import('./structures.js');
  for(const [id,label] of Object.entries(catalog.labels))
    $('structure').append(new Option(label.join(' · '),id));
  $('stage').addEventListener('click',e=>{
    const target=e.target.closest('[data-model]');
    if(!atlas||!target)return;
    $('structure').value=target.dataset.model;
    scene.focus('structures');inspect();
  });
  const {viewer}=await import('./viewer.js');
  scene=viewer($('stage'),pick,i=>{
    if(busy)return;
    $('event').value=i;
    rebuildGuide();update();
    $('zoomDisc').click();
  },name=>{if(!busy&&(!guided()||walkReady))view(name)});
  monitorGraphics($('stage').querySelector('canvas'));
  $('rodFallback').hidden=true;
  scene.proportions($('trueWidth').checked);

  update();view('whole',false);
}catch(error){
  console.warn('3D view unavailable',error);
  scene=null;
  $('tabs').hidden=true;
  $('pane').removeAttribute('aria-labelledby');
  $('pane').removeAttribute('role');
  $('rodViewer').classList.add('tracesOnly');
  $('rodFallback').hidden=false;
  $('loading').textContent='The 3D view needs WebGL 2 and a network connection. The simulated traces and flash controls still work.';
  $('hint').hidden=true;
  $('stage').removeAttribute('tabindex');
  $('stage').removeAttribute('aria-keyshortcuts');
  $('stage').removeAttribute('aria-label');
}
$('family').disabled=false;
for(const button of shortcuts)button.disabled=!scene&&button.dataset.rodView!=='replay';
$('rodViewer').setAttribute('aria-busy','false');
$('rodViewer').inert=false;

$('variant').onchange=async()=>{
  if(busy)return;
  const event=+$('event').value,variant=$('variant').value;
  kept.length=0;
  const ms=+$('scrub').value;
  await run(false,{options:{...patch.options,variant},index:selected},ms);
  $('event').value=event;
  rebuildGuide();update();
};
async function watch(key){
  if(!scene||busy)return;
  if(!trace.captures.length){
    const hit=patch.rods.findIndex(r=>r.length);
    if(hit<0)await run(false,{options:{...patch.options,isolated:selected,count:1},index:selected},0);
    else pick(hit);
  }
  await view('photon',false);
  if(!walkReady)return;
  const i=guide.findIndex(step=>step.key===key);
  $('steps').children[i].click();
  centerViewer();
  if(!reduced.matches)playGuide();
}
$('seeCa').onclick=()=>watch('feedback');
$('seeRgs').onclick=()=>watch('gtp');
$('seeCa').disabled=$('seeRgs').disabled=!scene;

$('context').onclick=()=>{
  if(!guided()||busy||!previousStep)return;
  stop();
  position=guide.indexOf(previousStep)+.64;
  const point=guidePosition(guide,position);
  $('scrub').value=5*Math.round(point.time*200);
  update();centerViewer();
};

// Ambient movement never advances a sample, guide index or trace.
let lastMotion=0;
function ambient(now){
  requestAnimationFrame(ambient);
  if(now-lastMotion<40)return;
  const dt=Math.min(.08,(now-lastMotion)/1000);
  lastMotion=now;
  if(!anim&&!busy&&!suspended&&!document.hidden&&(guided()||$('focus').value==='discs')&&$('ambient').checked)
    scene?.drift(dt);
}
$('ambient').checked=!reduced.matches;
requestAnimationFrame(ambient);

for(const button of root.querySelectorAll('[data-recovery]')){
  button.disabled=false;
  button.onclick=async()=>{
    if(busy)return;
    if(atlas)view('whole');
    if(!trace.captures.length){
      await run(false,{options:{...patch.options,isolated:selected,count:1},index:selected},0);
    }
    $('variant').value=button.dataset.recovery;
    await $('variant').onchange();
    centerViewer();
    $('replay').click();
  };
}
