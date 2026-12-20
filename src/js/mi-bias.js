import {information} from './association.js';

// Each base-four digit identifies one pick, in row-major order.
export function fourOutcomes(){
  const cells=[[0,0],[1,0],[0,1],[1,1]];
  return Array.from({length:256},(_,index)=>{
    const picks=[64,16,4,1].map(place=>Math.floor(index/place)%4);
    const counts=cells.map((_,i)=>picks.filter(v=>v===i).length);
    const {bits}=information(picks.map(i=>cells[i]),2);
    return {picks,counts,bits,key:bits.toFixed(10)};
  });
}

// The empirical bootstrap law is conditional on the observed joint counts.
export function biasSummary(values,observed) {
  if(!values.length) return null;
  const mean=values.reduce((s,v)=>s+v,0)/values.length;
  const bias=mean-observed;
  const se=values.length<2?null:Math.sqrt(
    values.reduce((s,v)=>s+(v-mean)**2,0)/(values.length-1));
  return {mean,bias,corrected:observed-bias,se};
}

export function biasPanel(root,refresh) {
  const controls=document.createElement('div');
  controls.className='miBias';
  controls.innerHTML=`<div class="bar" data-inference="effects">
    <label>Effects display <select><option value="raw">Raw bootstrap</option><option value="center">Recentered bootstrap</option></select></label>
    <label><input type="checkbox" checked> Show bias correction</label>
    </div><dl>${['Observed MI','Raw mean','Estimated bias','Corrected MI','Bootstrap SE'].map(t=>'<div><dt>'+t+'</dt><dd>—</dd></div>').join('')}</dl><p></p>`;
  root.append(controls);
  const select=controls.querySelector('select'),toggle=controls.querySelector('input');
  select.onchange=toggle.onchange=refresh;
  const fmt=v=>v==null?'—':v.toFixed(4);
  return (values,observed)=>{
    const stats=biasSummary(values,observed);
    const centered=select.value==='center';
    const shift=centered && stats?stats.bias:0;
    const corrected=toggle.checked && stats?stats.corrected:null;
    const results=[observed,stats?.mean,stats?.bias,corrected,stats?.se];
    controls.querySelectorAll('dd').forEach((el,i)=>{
      el.textContent=fmt(results[i]);
      el.parentElement.hidden=i===3 && !toggle.checked;
    });
    controls.querySelector('p').textContent='All values in bits. '+(centered?
      'Each displayed draw subtracts the estimated bias. The shifted mean coincides with orange. Intervals are shown only in Raw bootstrap.':
      'Teal marks the raw mean. Orange marks the observed MI.')+
      (corrected<0?' A negative corrected estimate signals overcorrection.':'');
    return {stats,shift,corrected,centered};
  };
}
