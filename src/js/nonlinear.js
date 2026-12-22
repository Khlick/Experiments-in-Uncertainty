import {mathMarkup,showMath} from './math.js';
import {mixTable} from './information-geometry.js';
import {inference} from './association-lab.js';
import {nearest,saturation} from './dependence.js';
const miTest=inference('miTest'),nullComparison=inference('miNull',true);
import {fit,calibration,crossValidation,information,shuffle} from './association.js';
import {dot,line,label,grid,teal,orange} from './plot.js';

const get = id => document.getElementById(id);
const set = (id,value) => { get(id).textContent=value; };
const value = id => Number(get(id).value);
const fmt = v => v===null ? 'Undefined' : Number(v.toFixed(3)).toFixed(3);
const rect = (x,y,w,h,color,opacity=1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" opacity="${opacity}"/>`;
function display(id,drawing,description) {
  get(id).innerHTML=drawing;
  get(id).setAttribute('aria-label',description);
}

const comparisonK=get('neighbors').cloneNode();
comparisonK.id='comparisonK';
const kLabel=document.createElement('label');
const kOutput=document.createElement('output');
kLabel.append('Neighbors k ',comparisonK,kOutput);
const comparisonBins=get('bins').cloneNode();
comparisonBins.id='comparisonBins';
const binLabel=document.createElement('label');
const binOutput=document.createElement('output');
binLabel.append('Bins per axis ',comparisonBins,binOutput);
const resolution=document.createElement('div');
resolution.className='bar';
resolution.append(binLabel,kLabel);
get('miNull').querySelector('.bar').after(resolution);
get('miTest').querySelector('.bar').insertAdjacentHTML('afterend','<div class="bar"><label>Bins per axis <input type="range" id="bootBins" min="2" max="20" value="8"><output id="bootGrid"></output></label></div>');
function experiments() {
  const buttons=document.querySelectorAll('[data-shape]');
  const random=()=>2*Math.random()-1;
  let shape='quadratic', draws, order, points, cells, bins, original;
  const X = x => 280+220*x;
  const Y = y => 190-70*y;
  function generate() {
    draws=Array.from({length:500},()=>[random(),random(),random()]);
    updateOrder();
  }
  function updateOrder() {
    order=shuffle(Array.from({length:value('size')},(_,i)=>i));
    update();
  }
  function update(clear=true) {
    const n=value('size'), a=value('noise'), slope=value('slope');
    const functions={
      linear:x=>slope*x, quadratic:x=>x*x, wave:x=>Math.sin(Math.PI*x), independent:(_,u)=>u
    };
    points=draws.slice(0,n).map(([x,u,e])=>[x,functions[shape](x,u)+a*e]);
    buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.shape===shape));
    get('slopeLabel').hidden=shape!=='linear';
    set('sizeOut',n);
    set('noiseOut',a.toFixed(2));
    set('slopeOut',slope.toFixed(1));
    const rule={linear:slope.toFixed(1)+'x',quadratic:'x²',wave:'sin(πx)',independent:'U'}[shape];
    showMath(get('rule'),'y = '+rule+(a?' + noise':''));
    const model=fit(points);
    set('correlation',fmt(model.r));
    set('determination',fmt(model.r2));
    set('angle',model.r===null?'Undefined':(180*Math.acos(model.r)/Math.PI).toFixed(1)+'°');
    let svg='';
    for (const x of grid(-1,1,4)) {
      svg+=line(X(x),50,X(x),330,'var(--grid)')+label(X(x),349,x);
    }
    for (const y of grid(-2,2,4)) {
      svg+=line(60,Y(y),500,Y(y),'var(--grid)')+label(50,Y(y)+5,y,'end');
    }
    svg+=label(280,368,'Input x','middle','axis')+label(22,190,'y','middle','axis');
    if (get('margins').checked) {
      const {cols,rows}=information(binPairs(20),20);
      const peak=Math.max(...cols,...rows);
      cols.forEach((c,i)=>{
        const h=39*c/peak;
        svg+=rect(60+22*i,46-h,21,h,teal,.68)+rect(505,Y(-2)-14*(i+1),60*rows[i]/peak,13,teal,.68);
      });
    }
    svg+='<defs><clipPath id="frame"><rect x="60" y="50" width="440" height="280"/></clipPath></defs><g clip-path="url(#frame)">';
    svg+='<g opacity=".7">'+points.map(([x,y])=>dot(X(x),Y(y),3.5)).join('')+'</g>';
    const showLine=get('line').checked;
    if (showLine) svg+='<g stroke-width="2.5">'+line(60,Y(model.predict(-1)),500,Y(model.predict(1)),orange)+'</g>';
    display('cloud',svg+'</g>',shape+' response, '+n+' pairs, correlation '+fmt(model.r));
    set('cloudCaption','Each dot is one pair.'+(showLine?' Orange shows the best-fitting straight line.':''));
    set('sourceLink',document.querySelector('[data-shape][aria-pressed=true]').textContent+' · '+n+' pairs ↑');
    compare();
    if(clear) restart();
  }
  function binPairs(b,data=points) {
    const index = u => Math.min(b-1,Math.max(0,Math.floor(b*u)));
    return data.map(([x,y])=>[index((x+1)/2),index((y+2)/4)]);
  }
  function shuffled(indices) {
    return information(cells.map(([i],k)=>[i,cells[indices[k]][1]]),bins);
  }
  let selected,counts=false;
  function heatmap(id,table,peak,marginPeak) {
    const w=260/bins,[col,row]=selected;
    const X=i=>44+i*w,Y=j=>292-(j+1)*w;
    let svg=rect(44,32,260,260,'var(--panel)');
    for(let i=0;i<bins;i++) {
      const height=26*table.cols[i]/marginPeak;
      svg+=rect(X(i),29-height,w-1,height,i===col?orange:teal)
        +rect(307,Y(i),37*table.rows[i]/marginPeak,w-1,i===row?orange:teal);
      for(let j=0;j<bins;j++) {
        const n=table.joint[i][j];
        svg+=rect(X(i),Y(j),w-1,w-1,counts?teal:'var(--grid)',counts?Math.sqrt(n/peak):.35);
        if(counts && n && bins<=13) svg+='<text x="'+(X(i)+w/2)+'" y="'+(Y(j)+w/2+4)+'" text-anchor="middle" style="font-size:12px;fill:'+(n/peak>.36?'var(--paper)':'var(--ink)')+'">'+n+'</text>';
      }
    }
    if(!counts) {
      svg+=rect(X(col),32,w,260,orange,.09)+rect(44,Y(row),260,w,orange,.09);
      points.forEach(([x],i)=>{
        const j=id==='joint'?i:order[i];
        const inside=cells[i][0]===col && cells[j][1]===row;
        svg+=dot(44+130*(x+1),292-65*(points[j][1]+2),points.length>300?2:2.8,inside?orange:teal);
      });
    }
    svg+='<rect x="'+X(col)+'" y="'+Y(row)+'" width="'+w+'" height="'+w+'" fill="none" stroke="'+orange+'" stroke-width="2.6"/>';
    for(let i=0;i<=4;i++) svg+=label(44+65*i,310,-1+i*.5)+label(36,297-65*i,i-2,'end');
    get(id).innerHTML=svg+label(174,332,'x')+label(12,163,'y');
  }
  const geometry=get('miGeometry');
  const maps=geometry.querySelectorAll('svg');
  const asNumber=v=>v===0?'0':Number(v.toPrecision(4)).toString();
  function showMix() {
    const t=value('blend')/100;
    const {cells:table,positive,negative,total}=mixTable(original,t);
    const [i,j]=selected, focus=table[i*bins+j], w=240/bins;
    get('mixBins').value=bins;
    set('mixBinsOut',bins);
    set('blendOut',value('blend')+'%');
    // Hold both color scales fixed over the blend. Negative p log₂(p/q)
    // reaches its minimum at p = q/e when that point is on the path.
    const start=mixTable(original,0).cells;
    const peak=Math.max(...start.map(c=>Math.max(c.mass,c.q)));
    const magnitude=Math.max(...start.map(c=>c.mass<c.q/Math.E?
      c.q/(Math.E*Math.LN2):Math.abs(c.bits)));
    const edge=Math.max(...original.cols,...original.rows);
    maps.forEach((svg,k)=>{
      const key=['mass','q','bits'][k];
      let marks='';
      for(const cell of table) {
        const v=cell[key],x=27+w*cell.i,y=264-w*(cell.j+1);
        marks+=rect(x,y,w-1,w-1,v<0?orange:teal,v?Math.sqrt(Math.abs(v)/(k===2?magnitude:peak)):0);
      }
      if(k!==2) for(let a=0;a<bins;a++) {
        const h=18*original.cols[a]/edge;
        marks+=rect(27+a*w,21-h,w-1,h,'currentColor',.6);
        marks+=rect(270,264-(a+1)*w,18*original.rows[a]/edge,w-1,'currentColor',.6);
      }
      svg.innerHTML=rect(27,24,240,240,'var(--grid)',.28)+marks+
        '<rect x="'+(27+i*w)+'" y="'+(264-(j+1)*w)+'" width="'+w+'" height="'+w+'" stroke="currentColor" stroke-width="2" fill="none"/>'+
        label(146,286,'x →')+label(13,149,'↑ y');
      svg.nextElementSibling.textContent=['p = ','q = ','Bits = '][k]+asNumber(focus[key]);
    });
    set('mixReadout','Column '+(i+1)+' · Row '+(j+1)+' from bottom · '+(focus.mass?
      asNumber(focus.mass)+' × log₂('+asNumber(focus.mass)+' / '+asNumber(focus.q)+') = '+asNumber(focus.bits)+' bits':
      'Zero probability contributes zero bits.'));
    geometry.querySelectorAll('.metrics output').forEach((out,k)=>out.value=asNumber([positive,negative,total][k]));
  }
  get('mixBins').oninput=()=>{
    get('bins').value=get('mixBins').value;
    get('bins').oninput();
  };
  get('blend').oninput=showMix;
  get('mixReset').onclick=()=>{get('blend').value=0;showMix();};
  maps.forEach(svg=>{
    svg.setAttribute('viewBox','0 0 300 295');
    svg.setAttribute('tabindex','0');
    svg.setAttribute('role','group');
    svg.setAttribute('aria-label',svg.previousElementSibling.textContent+'. Arrow keys select a cell.');
    svg.onkeydown=e=>get('joint').onkeydown(e);
    svg.onclick=e=>{
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(x<27||x>=267||y<=24||y>264) return;
      selected=[Math.floor((x-27)*bins/240),Math.floor((264-y)*bins/240)];
      inspect();
    };
  });
  function inspect() {
    showMix();
    const other=shuffled(order);
    const peak=Math.max(...original.joint.flat(),...other.joint.flat());
    const marginPeak=Math.max(...original.rows,...original.cols);
    heatmap('joint',original,peak,marginPeak);
    heatmap('shuffled',other,peak,marginPeak);
    const [i,j]=selected,n=points.length,c=original.cols[i],r=original.rows[j];
    const range=(k,span)=>'['+Number((span*(k/bins-.5)).toFixed(3))+', '+Number((span*((k+1)/bins-.5)).toFixed(3))+(k===bins-1?']':')');
    for(const [id,table] of [['bits',original],['nullBits',other]]) {
      const count=table.joint[i][j];
      set(id,count+' in cell · '+(100*count/n).toFixed(1)+'% of pairs · MI '+fmt(table.bits)+' bits');
    }
    const k=original.joint[i][j];
    get('cellReadout').innerHTML='<strong>x '+range(i,2)+' · y '+range(j,4)+'</strong><br>Expected under independence: '+mathMarkup(c+' × '+r+' ÷ '+n+' ≈ '+(c*r/n).toFixed(2))
      +'<br>Original row probability: '+(100*r/n).toFixed(1)+'% overall · '+(c?(100*k/c).toFixed(1)+'% within this column':'undefined in an empty column');
    const expected=c*r/n;
    const contribution=k?k/n*Math.log2(k/expected):0;
    get('cellReadout').innerHTML+='<br>Joint probability '+mathMarkup(k+' / '+n+' ≈ '+fmt(k/n))
      +' · Under independence '+fmt(expected/n)
      +'<br>Contribution to MI: '+mathMarkup((k?fmt(k/n)+' × log₂('+k+' / '+expected.toFixed(3)+') ≈ ':'')
      +contribution.toFixed(4))+' bits';
  }
  for(const id of ['joint','shuffled']) {
    const svg=get(id);
    svg.onclick=e=>{
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      if(p.x<44||p.x>=304||p.y<=32||p.y>292) return;
      selected=[Math.floor((p.x-44)*bins/260),Math.floor((292-p.y)*bins/260)];
      inspect();
    };
    svg.onkeydown=e=>{
      const delta={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if(!delta) return;
      e.preventDefault();
      selected=selected.map((v,i)=>Math.max(0,Math.min(bins-1,v+delta[i])));
      inspect();
    };
  }
  for(const id of ['showCounts','showDots']) get(id).onclick=()=>{
    counts=id==='showCounts';
    get('showDots').setAttribute('aria-pressed',!counts);
    get('showCounts').setAttribute('aria-pressed',counts);
    inspect();
  };
  function compare(reselect=true) {
    bins=value('bins');
    const description=bins+' × '+bins+' · Δx '+Number((2/bins).toFixed(3))+' · Δy '+Number((4/bins).toFixed(3));
    set('binsOut',description);
    get('localBins').value=get('bootBins').value=bins;
    set('localBinsOut',bins);
    comparisonBins.value=bins;
    binOutput.value=bins;
    set('bootGrid',description);
    cells=binPairs(bins);
    original=information(cells,bins);
    if(reselect) selected=cells.reduce((a,b)=>original.joint[b[0]][b[1]]>original.joint[a[0]][a[1]]?b:a);
    inspect();
    neighbors(points,order);
    set('discrete','Binned MI ('+bins+' bins per axis) '+fmt(original.bits)+' bits, shuffled '+fmt(shuffled(order).bits)+' bits');
  }
  buttons.forEach(button=>button.onclick=()=>{shape=button.dataset.shape;update();});
  get('resample').onclick=generate;
  get('size').oninput=updateOrder;
  get('noise').oninput=get('slope').oninput=update;
  get('line').onchange=get('margins').onchange=()=>update(false);
  function binned(row) {
    return information(binPairs(bins,row),bins).bits;
  }
  function restartComparison() {
    const k=value('neighbors');
    comparisonK.value=k;
    kOutput.value=k;
    function knn(row) {
      const result=nearest(row,k);
      return {value:result?.bits??null,window:result?.window};
    }
    nullComparison(points,[row=>({value:binned(row)}),knn],
      ['Grid '+bins+' × '+bins,'KNN k = '+k],true,bins);
  }
  function restart() {
    // Each joint bin occurs once per observation, so uniform picks weight bins by frequency.
    miTest(cells,row=>information(row,bins).bits,'MI (bits)',true,bins);
    restartComparison();
  }
  get('bins').oninput=()=>{compare();restart();};
  get('focus').oninput=()=>neighbors(points,order);
  comparisonK.oninput=get('neighbors').oninput=event=>{
    get('neighbors').value=event.target.value;
    neighbors(points,order);
    restartComparison();
  };
  get('shuffle').onclick=()=>{order=shuffle(order);compare(false);};
  for(const id of ['localBins','bootBins','comparisonBins']) get(id).oninput=()=>{
    get('bins').value=get(id).value;
    get('bins').oninput();
  };
  get('randomizeMI').onclick=()=>get('shuffle').click();
  generate();
}
function neighbors(points,order) {
  const k=value('neighbors');
  get('focus').max=points.length;
  const i=value('focus')-1;
  set('neighborOut',k);
  set('focusOut',i+1);
  const estimate=nearest(points,k,i);
  const other=nearest(points.map(([x],j)=>[x,points[order[j]][1]]),k);
  const x=u=>240+182*u,y=v=>155-65*v;
  let ink='';
  for(const t of grid(0,1,value('bins'))) {
    ink+=line(58+364*t,25,58+364*t,285,'var(--grid)')+line(58,25+260*t,422,25+260*t,'var(--grid)');
  }
  for(const u of grid(-1,1,4)) ink+=label(x(u),305,u);
  for(const v of grid(-2,2,4)) ink+=label(44,y(v)+4,v,'end');
  const [u,v]=points[i];
  if(estimate) {
    const {dx,dy,nx,ny}=estimate.window;
    const a=Math.max(58,x(u-dx)),b=Math.min(422,x(u+dx)),c=Math.max(25,y(v+dy)),d=Math.min(285,y(v-dy));
    ink+=rect(a,25,b-a,260,teal,.14)+rect(58,c,364,d-c,teal,.14)
      +'<rect x="'+a+'" y="'+c+'" width="'+(b-a)+'" height="'+(d-c)+'" stroke="'+orange+'" fill="none"/>';
    set('neighborCount','Inside strips · x '+nx+' · y '+ny+' (excluding the focus)');
    set('continuous','KNN · '+fmt(estimate.bits)+' bits · shuffled '+fmt(other.bits)+' bits');
  } else {
    set('continuous','Constant coordinate · continuous estimate unavailable');
    set('neighborCount','');
  }
  ink+=points.map(([a,b])=>dot(x(a),y(b),3)).join('')+dot(x(u),y(v),6,orange);
  display('neighborhood',ink,'Nearest neighbor window and marginal strips');
  get('neighborhood').onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('neighborhood').getScreenCTM().inverse());
    const distances=points.map(([a,b])=>Math.hypot(x(a)-p.x,y(b)-p.y));
    get('focus').value=distances.indexOf(Math.min(...distances))+1;
    neighbors(points,order);
  };
}
const curveData=grid(.5,8,15).map((x,i)=>[x,8*(1-Math.exp(-.55*x))+.28*Math.sin(i*4)]);
function curve() {
  const k=value('rate'),model=saturation(curveData,k),linear=fit(curveData);
  set('rateOut',k.toFixed(2));
  const x=u=>45+48*u,y=v=>252-23*v;
  let ink='';
  for(const v of grid(0,10,5)) ink+=line(45,y(v),429,y(v),'var(--grid)')+label(33,y(v)+4,v,'end');
  for(const u of grid(0,8,4)) ink+=label(x(u),274,u);
  ink+=line(x(0),y(linear.predict(0)),x(8),y(linear.predict(8)),'currentColor','5 4')
    +'<polyline fill="none" stroke="'+orange+'" stroke-width="2.5" points="'+grid(0,8,100).map(u=>[x(u),y(model.predict(u))]).join(' ')+'"/>';
  for(const [u,v] of curveData) ink+=line(x(u),y(v),x(u),y(model.predict(u)),teal)+dot(x(u),y(v),4);
  display('saturation',ink,'Saturating fit compared with a straight line');
  set('sseOut','A = '+fmt(model.a)+' · Curve SSE '+fmt(model.sse)+' · Line SSE '+fmt(linear.sse));
}
get('rate').oninput=curve;
get('minimize').onclick=()=>{
  const rates=grid(.05,1.5,145);
  get('rate').value=rates.reduce((a,b)=>saturation(curveData,a).sse<saturation(curveData,b).sse?a:b);
  curve();
};
experiments();
curve();
