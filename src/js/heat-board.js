import {clock,parameters,resetBoard,updateCells} from './heat-controller.js';
const get=id=>document.getElementById(id);
const root=get('hardware');
let board=resetBoard(),switches=0x0180,timer;
const modes=['RESET','IDLE','LOAD','STEP','RUN'];
get('modes').innerHTML=modes.map(m=>'<span>'+m+'</span>').join('');
const keys=Array.from({length:16},(_,j)=>{
  const key=document.createElement('button'),i=15-j;
  key.innerHTML='<small>'+i+'</small><i></i><b></b><span></span>';
  key.onclick=()=>{switches^=1<<i;draw();};
  get('registers').append(key);
  return key;
});
function draw(){
  const {cells,state,time,steps}=board;
  const {shift,dt}=parameters(switches);
  keys.forEach((key,j)=>{
    const i=15-j,v=cells[i],on=Boolean(switches&(1<<i));
    key.style.setProperty('--heat',v/255);
    key.setAttribute('aria-pressed',on);
    key.setAttribute('aria-label','Switch '+i+', stored value '+v);
    key.querySelector('b').textContent=v;
  });
  [...get('modes').children].forEach(el=>el.classList.toggle('lit',el.textContent===state));
  for(const button of root.querySelectorAll('[data-command]')) button.disabled=state!=='IDLE';
  get('tick').textContent=state==='RESET'?'Release reset':state==='LOAD'?'Latch switches':state==='STEP'?'Write cells':'Clock';
  get('tick').disabled=['RUN','IDLE'].includes(state);
  get('runBoard').disabled=!['RUN','IDLE'].includes(state);
  get('runBoard').textContent=state==='RUN'?'Pause':'Run';
  get('registerInfo').textContent='SW1:0 = '+(switches&3).toString(2).padStart(2,'0')+' · λ = 1/'+(2**shift)+' · '+dt+' cs per step · '+steps+' steps · '+(time/100).toFixed(2)+' simulated s';
  const next=updateCells(cells,shift);
  get('logic').textContent=({
    RESET:'Reset cleared the cells and counters. Release reset to enter IDLE.',
    IDLE:'Choose Load to copy the switches, Step for one update or Run to repeat.',
    LOAD:'Load enabled. Latch all 16 switches together on the next clock edge.',
    STEP:'Step enabled. Predict cell 7 before writing all 14 interior cells together.',
    RUN:'Run enabled. Each tick writes one new row. Pause returns to IDLE.'
  })[state];
  get('cellMath').textContent='Next diffusion step at cell 7 · '+cells[7]+' + floor(('+cells[6]+' − 2 × '+cells[7]+' + '+cells[8]+') / '+2**shift+') = '+next[7];
}
function advance(command){
  board=clock(board,switches,command);
  draw();
  clearTimeout(timer);
  if(board.state==='RUN') timer=setTimeout(()=>advance(),650/Number(get('boardSpeed').value));
}
get('boardSpeed').oninput=e=>get('boardRate').value=e.target.value+'×';
get('tick').onclick=()=>advance();
get('runBoard').onclick=()=>advance(board.state==='RUN'?'PAUSE':'RUN');
get('resetBoard').onclick=()=>advance('RESET');
for(const button of root.querySelectorAll('[data-command]')) button.onclick=()=>advance(button.dataset.command);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&board.state==='RUN') advance('PAUSE');});
advance();
