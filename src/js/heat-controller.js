// Teaching model of heat_fsm, heat_pattern_loader, heat_sim_params and heat_update_16.
// One RUN tick represents an enabled update. Clock dividers and bursts are omitted.
export const resetBoard=()=>({state:'RESET',cells:Array(16).fill(0),steps:0,time:0});
export function parameters(switches){
  const mode=switches&3;
  return {shift:[3,2,1,2][mode],dt:[12,23,46,23][mode]};
}
export function updateCells(cells,shift){
  return cells.map((v,i)=>{
    if(i===0||i===15) return v;
    const delta=(cells[i-1]-2*v+cells[i+1])>>shift;
    return Math.min(255,Math.max(0,v+delta));
  });
}
export function clock(board,switches,command){
  const {state,cells,time,steps}=board;
  if(command==='RESET') return resetBoard();
  if(state==='RESET'||state==='RUN'&&command==='PAUSE') return {...board,state:'IDLE'};
  if(state==='IDLE') return {...board,state:['LOAD','STEP','RUN'].includes(command)?command:'IDLE'};
  if(state==='LOAD') return {...board,state:'IDLE',cells:cells.map((_,i)=>switches&(1<<i)?255:0)};
  const {shift,dt}=parameters(switches);
  return {...board,state:state==='STEP'?'IDLE':'RUN',cells:updateCells(cells,shift),
    steps:(steps+1)&0xffffff,time:(time+dt)&0xffffff};
}
