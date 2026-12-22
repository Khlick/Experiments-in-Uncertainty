import {showMath} from './math.js';
import './expand.js';
import {playback} from './playback.js';
import {factor,solve,iterate,chain,stiffness,loads} from './linear-model.js';
import {grid,dot,line,path,label,teal,orange} from './plot.js';

const get=id=>document.getElementById(id),num=id=>+get(id).value;
const fmt=v=>Number(v.toPrecision(5));
const col=v=>v.map(x=>[x]);
function matrix(A,highlight=-1){
  const rows=A.map((row,i)=>{
    const cells=row.map(v=>'<mtd><mn>'+fmt(v)+'</mn></mtd>').join('');
    return '<mtr class="'+(i===highlight?'activeRow':'')+'">'+cells+'</mtr>';
  });
  return '<mrow><mo>[</mo><mtable class="matrix">'+rows.join('')+'</mtable><mo>]</mo></mrow>';
}
function spring(a,b,y){
  const points=[[a,y],[a+10,y]];
  for(let i=1;i<12;i++) points.push([a+10+(b-a-20)*i/12,y+(i%2?-8:8)]);
  return path([...points,[b-10,y],[b,y]],teal);
}
let K,F,f,u,stage,jacobi,seidel;
const showSteps=playback('eliminate',i=>{
  const s=stage[i];
  get('augmented').innerHTML='<math>'+matrix(s.A.map((row,j)=>[...row,s.b[j]]),s.row)+'</math>';
  get('operation').textContent=s.text;
  showMath(get('partial'),'u = [ '+s.sol.join('   ')+' ] m');
  get('stepTitle').textContent='Step '+i+' of '+(stage.length-1);
});
function eliminate(){
  const order=get('reverse').checked?[2,1,0]:[0,1,2];
  const A=order.map(j=>K[j]),b=order.map(j=>f[j]);
  const fac=get('reverse').checked||!get('pivot').checked?factor(A,get('pivot').checked):F;
  const sol=['?','?','?'];
  const frame=(A,text,row)=>({A,b:b.slice(),sol:sol.slice(),text,row});
  stage=[frame(A,'Start with the three force balances. The last column contains loads in N.')];
  for(const op of fac.ops){
    const {k,i,m}=op;
    if(op.swap) [b[k],b[i]]=[b[i],b[k]];
    else b[i]-=m*b[k];
    stage.push(frame(op.U,op.swap?'Exchange rows '+(k+1)+' and '+(i+1)+' before dividing.':
      'R'+(i+1)+' ← R'+(i+1)+' − ('+fmt(m)+') R'+(k+1)+'. This cancels column '+(k+1)+' in the highlighted row. Apply the same operation to its load.',i));
  }
  if(fac.error) stage.push(frame(stage.at(-1).A,fac.error));
  else for(let i=2;i>=0;i--){
    sol[i]=fmt(u[i]);
    stage.push(frame(fac.U,'Back substitution · solve row '+(i+1)+' for u'+(i+1)+'. Subtract known terms from '+fmt(b[i])+' N, then divide by '+fmt(fac.U[i][i])+' N/m to get '+fmt(u[i])+' m.',i));
  }
  get('factors').innerHTML=fac.error?fac.error:'<math><mi>L</mi><mo>=</mo>'+matrix(fac.L)+'</math><math><mi>U</mi><mo>=</mo>'+matrix(fac.U)+'</math>';
  get('permutation').textContent=fac.error?'':'Row order after pivoting · '+fac.order.map(i=>i+1).join(', ');
  showSteps(stage.length-1);
}
const sweep=playback('sweeps',i=>{
  const x=k=>80+k*13,y=v=>235-11.5*(Math.log10(Math.max(1e-16,v))+16);
  let ink=label(80,23,'Residual norm (N)','start')+label(314,292,'Complete sweeps');
  for(let e=-16;e<=2;e+=3) ink+=line(80,y(10**e),548,y(10**e),'var(--grid)')+label(72,y(10**e)+4,'1e'+e,'end');
  for(const k of grid(0,36,6)) ink+=label(x(k),265,k);
  for(const [rows,color] of [[jacobi,teal],[seidel,orange]]){
    ink+=path(rows.slice(0,i+1).map((r,k)=>[x(k),y(r.norm)]),color)+dot(x(i),y(rows[i].norm),5,color);
  }
  get('trend').innerHTML=ink;
  get('sweepNumber').textContent='Sweep '+i+' of 36 · '+(i===0?'Both guesses start at zero displacement.':(jacobi[i].norm<seidel[i].norm?'Teal (Jacobi)':jacobi[i].norm>seidel[i].norm?'Orange (Gauss–Seidel)':'Neither method')+' has the smaller force imbalance.');
  for(const [id,r] of [['jacobi',jacobi[i]],['seidel',seidel[i]]])
    get(id).textContent='['+r.x.map(fmt).join(', ')+'] m · '+fmt(r.norm)+' N';
});
function update(){
  const k=stiffness.map((_,i)=>num('k'+i));
  f=loads.map((_,i)=>num('f'+i));
  for(const el of document.querySelectorAll('#chain input')) el.previousElementSibling.value=el.value;
  const next=chain(k);
  if(!K||K.some((r,i)=>r.some((v,j)=>v!==next[i][j]))){K=next;F=factor(K);}
  u=solve(F,f);
  const scale=47/Math.max(2,...u.map(Math.abs));
  const pos=[25,...u.map((v,i)=>165+140*i+scale*v),585];
  let ink=label(305,24,'Applied loads (N)');
  for(let j=0;j<4;j++){
    ink+=spring(pos[j]+(j?15:0),pos[j+1]-(j===3?0:15),125);
  }
  for(const w of [25,585]) ink+=line(w,90,w,160);
  for(let j=0;j<3;j++){
    const x=pos[j+1],o=165+140*j;
    ink+=line(o,76,o,188,'var(--muted)','4 4')+dot(x,125,16,teal)
      +'<text x="'+x+'" y="130" text-anchor="middle" style="fill:var(--paper)">'+(j+1)+'</text>'
      +label(o,218,fmt(u[j])+' m')+line(o,180,x,180,teal)+dot(x,180,3);
    if(f[j]) ink+=line(x,65,x+f[j]*8,65,orange).replace('<line','<line stroke-width="3" marker-end="url(#forceTip)"');
    ink+=label(x,52,f[j]);
  }
  get('rig').innerHTML='<defs><marker id="forceTip" orient="auto" refX="5" refY="3" markerWidth="6" markerHeight="6"><path d="M0 0L6 3L0 6Z" fill="'+orange+'"/></marker></defs>'+ink;
  const focus=num('node');
  showSystem(focus);
  const left=-k[0]*u[0],right=-k[3]*u[2];
  get('balance').textContent='Left reaction '+fmt(left)+' N · right reaction '+fmt(right)+' N · net force '+fmt(left+right+f.reduce((a,b)=>a+b,0))+' N';
  eliminate();
  jacobi=iterate(K,f,false);seidel=iterate(K,f,true);
  sweep(36,1);
}
for(const el of document.querySelectorAll('#chain input')) el.oninput=update;
function showSystem(row){
  get('system').innerHTML='<math>'+matrix(K,row)+matrix(col(u),row)+'<mo>=</mo>'+matrix(col(f),row)+'</math>';
}
get('node').onchange=()=>showSystem(num('node'));
get('reverse').onchange=get('pivot').onchange=eliminate;
get('restore').onclick=()=>{
  [...stiffness,...loads].forEach((v,i)=>get(i<4?'k'+i:'f'+(i-4)).value=v);
  update();
};
get('soft').onclick=()=>{get('k0').value=get('k3').value=.05;update();};
update();
