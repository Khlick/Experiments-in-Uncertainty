import {get,num,axes} from './study-ui.js';
import {dot,label,line,path,teal,orange} from './plot.js';
import {shortcuts} from './review-ui.js';
import {training,validation,split,best,candidates,grow,leaf,errors} from './tree-model.js?v=8';

const purple='var(--crest)';
const {x,y,ink}=axes([0,18],[0,1.8],'Vibration (mm/s)','Temperature above setpoint (°C)');
const Y=v=>y(v/10);
const threshold=(key,value)=>key==='t'?value+' °C':value/10+' mm/s';
const question=node=>(node.key==='t'?'T':'V')+' < '+threshold(node.key,node.cut);
const color=node=>node.p>.5?orange:teal;
const ring=(a,b,r,stroke)=>`<circle cx="${a}" cy="${b}" r="${r}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
function symbol(r){
  const a=x(r.t),b=Y(r.v);
  return r.fault?`<path d="M${a} ${b-7}l7 7-7 7-7-7Z" fill="${orange}"/>`:dot(a,b,5.5);
}
function boundary(key,cut,[l,r,b,t],stroke){
  return key==='t'?line(x(cut),Y(b),x(cut),Y(t),stroke):line(x(l),Y(cut),x(r),Y(cut),stroke);
}
const domain=[0,18,0,18];
const rule=()=>get('criterion').value;
const chosen=()=>split(training,get('feature').value,num('cut')+.5,rule());
const dec=n=>n.toFixed(3);
function first(){
  const s=chosen(),axis=s.key==='t'?'ew':'ns';
  const plot=get('scatter');
  plot.style.cursor=axis+'-resize';
  plot.innerHTML=ink+training.map(symbol).join('')+
    boundary(s.key,s.cut,domain,purple).replace('<line','<line stroke-width="3"')+
    dot(s.key==='t'?x(s.cut):x(18),s.key==='v'?Y(s.cut):Y(18),7,purple);
  get('cutOut').value=threshold(s.key,s.cut);
  get('question').textContent=question(s)+'?';
  get('branches').innerHTML=s.children.map((c,i)=>
    '<div><strong>'+(i?'No':'Yes')+' · '+c.faults+'/'+c.rows.length+' shutdowns</strong>'+
    '<div class="marks">'+c.rows.map(r=>r.fault?'<span>◆</span>':'●').join(' ')+'</div>Impurity '+dec(c.loss)+'</div>').join('');
  const units=rule()==='entropy'?' bits':'';
  get('gain').textContent='Before '+dec(s.gain+s.remaining)+' · Remaining '+dec(s.remaining)+' · Reduction '+dec(s.gain)+units;
  const options=candidates(training,rule()),peak=best(training,rule());
  get('profile').innerHTML=options.filter(o=>o.key===s.key).map((o,i)=>{
    const h=70*o.gain/peak.gain;
    return `<rect x="${15+i*25}" y="${77-h}" width="20" height="${Math.max(1,h)}" fill="${o.cut===s.cut?purple:teal}"><title>${question(o)} · ${dec(o.gain)}</title></rect>`;
  }).join('')+label(200,100,'Reduction from lowest to highest cutoff');
  const leaders=options.filter(o=>Math.abs(o.gain-peak.gain)<1e-12);
  get('rank').textContent='Best of 30 cuts · '+leaders.map(question).join(' or ')+' · '+dec(peak.gain)+units;
  if(get('root').value==='manual')render();
}
function setCut(s){
  get('feature').value=s.key;
  get('cut').value=s.cut-.5;
  first();
}
const scatter=get('scatter');
function drag(e){
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(scatter.getScreenCTM().inverse());
  const v=get('feature').value==='t'?(point.x-x(0))/(x(1)-x(0)):(point.y-Y(0))/(Y(1)-Y(0));
  const cut=Math.min(15,Math.max(1,Math.floor(v)));
  if(cut!==num('cut')){get('cut').value=cut;first();}
}
scatter.onpointerdown=e=>{scatter.setPointerCapture(e.pointerId);drag(e);};
scatter.onpointermove=e=>{if(scatter.hasPointerCapture(e.pointerId))drag(e);};
for(const id of ['cut','feature','criterion'])get(id).oninput=first;
get('best').onclick=()=>setCut(best(training,rule()));
get('resetSplit').onclick=()=>{get('criterion').value='entropy';setCut({key:'t',cut:8.5});};

let revealed=false;
function regions(node,box){
  const [l,r,b,t]=box;
  if(!node.children)return `<rect x="${x(l)}" y="${Y(t)}" width="${x(r)-x(l)}" height="${Y(b)-Y(t)}" fill="${color(node)}" opacity=".15"/>`;
  const cut=node.cut;
  const boxes=node.key==='t'?[[l,cut,b,t],[cut,r,b,t]]:[[l,r,b,cut],[l,r,cut,t]];
  return node.children.map((child,i)=>regions(child,boxes[i])).join('')+boundary(node.key,cut,box,'currentColor');
}

// Give each leaf one column, then center parents over their two children.
function diagram(root,row){
  let columns=0,levels=0,links='',nodes='',selectedX=0;
  const route=[];
  function visit(node,level,active){
    levels=Math.max(levels,level);
    const b=24+level*64;
    let a;
    if(node.children){
      const next=Number(row[node.key]>=node.cut);
      if(active)route.push(question(node)+'? '+(next?'No':'Yes'));
      const children=node.children.map((child,i)=>visit(child,level+1,active&&i===next));
      a=(children[0]+children[1])/2;
      children.forEach((v,i)=>{
        links+=line(a,b+14,v,b+49,active&&i===next?purple:'var(--line)').replace('<line','<line stroke-width="2"');
      });
    }else{
      a=60+120*columns++;
      if(active)selectedX=a;
    }
    const border=active?purple:'var(--line)';
    nodes+=`<rect x="${a-57}" y="${b-15}" width="114" height="30" rx="7" fill="var(--panel)" stroke="${border}" stroke-width="${active?3:1}"/>`;
    nodes+=node.children?label(a,b+5,question(node)):dot(a-33,b,5,color(node))+label(a+6,b+5,node.faults+'/'+node.rows.length);
    return a;
  }
  visit(root,0,true);
  const tree=get('tree');
  tree.setAttribute('viewBox','0 0 '+120*columns+' '+(48+64*levels));
  tree.style.width=120*columns+'px';
  tree.innerHTML=links+nodes;
  const viewport=tree.parentElement;
  viewport.scrollLeft=selectedX-viewport.clientWidth/2;
  const end=leaf(root,row);
  get('treeTitle').textContent=columns+' '+(columns===1?'leaf':'leaves')+' · '+levels+' levels of questions';
  get('route').textContent=row.t+' °C, '+row.v/10+' mm/s · '+route.concat(end.p>.5?'Predict shutdown':'Predict completion').join(' → ');
}
function errorPlot(trees,d){
  const X=i=>44+86*i,Y=n=>121-n*8;
  let html=label(44,16,'Mistakes','start')+label(385,153,'Depth','end');
  for(const n of [0,4,8,12])html+=line(44,Y(n),388,Y(n),'var(--grid)')+label(25,Y(n)+4,n);
  html+=line(X(d),23,X(d),125,purple,'4 3');
  trees.forEach((_,i)=>html+=label(X(i),137,i));
  for(const rows of revealed?[training,validation]:[training]){
    const points=trees.map((tree,i)=>[X(i),Y(errors(tree,rows))]);
    const stroke=rows===training?teal:orange;
    html+=path(points,stroke)+points.map(([a,b])=>dot(a,b,4,stroke)).join('');
  }
  get('errors').innerHTML=html;
}
function render(){
  const mode=get('root').value,d=num('depth');
  const criterion=mode==='manual'?rule():mode==='gini'?'gini':'entropy';
  const root=mode==='manual'?chosen():mode==='alternative'?{key:'t',cut:4.5}:null;
  const trees=Array.from({length:5},(_,i)=>grow(training,i,criterion,root));
  const tree=trees[d],rows=revealed?validation:training;
  const selected=rows[num('case')];
  get('depthOut').value=d;
  get('grow').disabled=d===4;
  get('validate').textContent=revealed?'Show training':'Reveal validation';
  get('regions').innerHTML=ink+regions(tree,domain)+rows.map(r=>symbol(r)+
    (Number(leaf(tree,r).p>.5)!==r.fault?ring(x(r.t),Y(r.v),10,'currentColor'):'')+
    (r===selected?ring(x(r.t),Y(r.v),14,purple):'')+
    `<circle cx="${x(r.t)}" cy="${Y(r.v)}" r="10" fill="transparent" data-row="${rows.indexOf(r)}"/>`).join('');
  get('mistakes').textContent='Showing '+(revealed?'validation':'training')+' shifts. Teal line · '+errors(tree,training)+'/16 training.'+
    (revealed?' Orange line · '+errors(tree,validation)+'/16 validation.':'');
  diagram(tree,selected);
  errorPlot(trees,d);
}
training.forEach((_,i)=>get('case').add(new Option(String(i+1),i)));
get('regions').onclick=e=>{
  if(e.target.dataset.row!==undefined){get('case').value=e.target.dataset.row;render();}
};
for(const id of ['root','depth','case'])get(id).oninput=render;
get('grow').onclick=()=>{get('depth').stepUp();render();};
get('validate').onclick=()=>{revealed=!revealed;render();};
function preset(name){
  if(name==='tie'){
    get('criterion').value='entropy';
    setCut({key:'v',cut:3.5});
    return 'feature';
  }
  if(['entropy','gini'].includes(name)){
    get('criterion').value=name;
    setCut(best(training,name));
    return 'criterion';
  }
  revealed=name!=='reset';
  get('root').value=name==='alternative'?'alternative':'entropy';
  get('depth').value=name==='four'?4:2;
  get('case').value=0;
  render();
  return 'depth';
}
get('resetTree').onclick=()=>preset('reset');
shortcuts(preset);
first();
render();
