import {inferenceFooter} from './inference-footer.js';
import {get,num,listen,results} from './study-ui.js';
import {dot,label,line,orange,teal} from './plot.js';
import {alphaControl,markNull} from './rejection.js';
import {calendars,pairs,knox,expected,shuffle} from './cluster-model.js';

async function start(){
  const {marks,pumps}=await (await fetch('src/data/soho.json')).json();
  const dates=calendars(marks);
  const x=v=>20+(v-500)*.29,y=v=>22+v*.29;
  let edges,days,observed,latest,timer;
  const draws=[];
  const alpha=alphaControl(get('play'),()=>get('nullCounts').refreshAlpha(),'clusterAlpha');

  inferenceFooter(alpha.closest('.lab'));
  function inspect(){
    const f=num('event')-1,[u,v]=marks[f],day=days[f],lag=num('lag');
    const nearby=new Set();
    for(let i=0;i<edges.length;i+=2){
      if(edges[i]===f) nearby.add(edges[i+1]);
      if(edges[i+1]===f) nearby.add(edges[i]);
    }
    const totals=Array(11).fill(0),local=totals.slice();
    let hits=0;
    let ink='<circle cx="'+x(u)+'" cy="'+y(v)+'" r="'+.29*num('radius')+'" fill="'+teal+'" fill-opacity=".09" stroke="'+teal+'"/>';
    marks.forEach(([a,b],i)=>{
      totals[days[i]-1]++;
      if(!nearby.has(i)&&i!==f) ink+=dot(x(a),y(b),2,'var(--muted)');
    });
    for(const i of nearby){
      local[days[i]-1]++;
      const match=Math.abs(days[i]-day)<=lag;
      if(match) hits++;
      ink+=dot(x(marks[i][0]),y(marks[i][1]),3.2,match?orange:teal);
    }
    pumps.forEach(([a,b])=>ink+=line(x(a)-4,y(b),x(a)+4,y(b))+line(x(a),y(b)-4,x(a),y(b)+4));
    get('neighborhood').innerHTML=ink+dot(x(u),y(v),6,'currentColor')+dot(x(u),y(v),3,'var(--paper)');
    get('local').textContent='Mark '+(f+1)+' · Day '+day+' · '+nearby.size+' spatial neighbors · '+hits+' close in both';
    ink='';
    for(const [k,counts] of [totals,local].entries()){
      const max=Math.max(1,...counts),base=114+k*138;
      ink+=label(12,base-92,(k?'Neighbors only':'All marks')+' · peak '+Math.max(...counts),'start');
      counts.forEach((n,i)=>{
        const a=30+i*29,h=68*n/max,inside=Math.abs(i+1-day)<=lag;
        if(inside) ink+='<rect x="'+(a-14)+'" y="'+(base-84)+'" width="29" height="84" fill="'+orange+'" opacity=".12"/>';
        ink+='<rect x="'+(a-10)+'" y="'+(base-h)+'" width="20" height="'+h+'" fill="'+(inside?orange:teal)+'"/>';
        if(n) ink+=label(a,base-h-3,n);
        ink+=label(a,base+17,i+1);
      });
    }
    get('days').innerHTML=ink+label(176,292,'Simulated day');
  }
  function render(){
    const n=draws.length;
    let ink='';
    for(let d=1;d<=11;d++) ink+=label(28,230-19*(d-1),d,'end');
    marks.forEach(([a,b],i)=>{
      const px=38+(a-500)*.2,py=225-(latest[i]-1)*19;
      ink+=dot(px,py+(i%7-3)*1.6,2.2,teal);
    });
    get('cloud').innerHTML=label(8,15,'Day','start')+ink+label(180,255,'Horizontal position on map →');
    get('current').textContent=n?'Shuffle '+n+' · '+draws.at(-1)+' close pairs':'Original · '+observed+' close pairs';
    const ref=expectedValue;
    const span=Math.max(5,Math.ceil(Math.sqrt(ref)*4));
    let lo=Math.max(0,Math.floor(ref-span)),hi=Math.ceil(ref+span);
    for(const v of draws){lo=Math.min(lo,v);hi=Math.max(hi,v);}
    const step=Math.max(1,Math.ceil((hi-lo+1)/36));
    const bins=Array(Math.ceil((hi-lo+1)/step)).fill(0);
    let extreme=0;
    for(const v of draws){
      bins[Math.floor((v-lo)/step)]++;
      if(v>=observed) extreme++;
    }
    hi=lo+bins.length*step;
    const scale=v=>22+316*(v-lo)/ (hi-lo);
    const peak=Math.max(1,...bins);
    ink=label(12,17,'Shuffles · peak '+Math.max(...bins),'start')+label(348,17,'Observed '+observed,'end');
    bins.forEach((v,i)=>{
      const h=v/peak*135;
      ink+='<rect x="'+scale(lo+i*step)+'" y="'+(195-h)+'" width="'+(316/bins.length-.7)+'" height="'+h+'" fill="'+teal+'"/>';
    });
    ink+=line(22,195,338,195)+label(22,215,lo,'start')+label(338,215,hi-1,'end')+label(180,239,'Pairs close in both');
    if(observed>=lo&&observed<hi) ink+=line(scale(observed+.5),50,scale(observed+.5),195,orange,'4 3');
    else ink+=label(180,258,observed<lo?'← Observed below range':'Observed above range →');
    const svg=get('nullCounts');
    svg.innerHTML=ink;
    markNull(svg,alpha,draws,false,v=>scale(v+1),lo-1,hi-1,50,195);
    get('test').textContent=n?extreme+' of '+n+' at least as large · p ≈ '+Number(((1+extreme)/(1+n)).toPrecision(4)):'Choose One shuffle to begin';
  }
  let expectedValue;
  function stop(){
    clearInterval(timer);timer=null;get('play').textContent='Play';
  }
  function reset(){
    stop();draws.length=0;latest=days;render();
  }
  function update(){
    days=dates[get('calendar').value];
    edges=pairs(marks,num('radius'));
    observed=knox(edges,days,num('lag'));
    expectedValue=expected(edges,days,num('lag'));
    results('summary',[['All pairs',marks.length*(marks.length-1)/2],['Close in space',edges.length/2],['Close in both',observed],['Expected after shuffle',expectedValue.toFixed(1)]]);
    get('settings').textContent=get('calendar').selectedOptions[0].text+' · ≤ '+num('radius')+' map units · ≤ '+num('lag')+' days';
    inspect();reset();
  }
  function add(n){
    for(let i=0;i<n;i++){
      latest=shuffle(days);
      draws.push(knox(edges,latest,num('lag')));
    }
    render();
  }
  get('neighborhood').onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('neighborhood').getScreenCTM().inverse());
    const distances=marks.map(([a,b])=>Math.hypot(p.x-x(a),p.y-y(b)));
    get('event').value=1+distances.indexOf(Math.min(...distances));
    inspect();
  };
  listen('event',inspect);
  listen('calendar lag radius',update);
  get('one').onclick=()=>{stop();add(1);};
  get('batch').onclick=()=>{stop();add(999);};
  get('clear').onclick=reset;
  get('play').onclick=()=>{
    if(timer) return stop();
    get('play').textContent='Pause';add(1);timer=setInterval(()=>add(1),350);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  update();
}
start().catch(e=>{console.error(e);get('local').textContent='Unable to draw the map. Reload through the book server.';});
