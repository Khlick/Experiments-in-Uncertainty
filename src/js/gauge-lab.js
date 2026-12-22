import {val,bind,chart,stats,fmt,path,teal,orange,dot} from './practice-ui.js';
import {gauges} from './gauges.js';
import {chain,stiffness} from './linear-model.js';
bind('gaugeLab',()=>{
  const d=val('independentGauge'),theta=val('gaugeAngle')*Math.PI/180;
  const {large,small,shift}=gauges(d,.01);
  const points=Array.from({length:181},(_,i)=>Math.PI*i/90);
  function show(id,transform){
    chart(id,transform?'Reading 1 (mm)':'Block 1 (mm)',transform?'Reading 2 (mm)':'Block 2 (mm)',[-1.5,1.5],[-1.5,1.5],(x,y)=>{
      const pair=t=>[x(Math.cos(t)),y(transform?(1-d)*Math.cos(t)+d*Math.sin(t):Math.sin(t))];
      return path(points.map(pair),teal)+path([[x(0),y(0)],pair(theta)],orange)+dot(...pair(theta),5,orange);
    },true);
  }
  show('gaugeInput',false);show('gaugeOutput',true);
  stats('gaugeLabStats',[['Largest stretch',fmt(large)],['Smallest stretch',fmt(small)],['Condition',small?fmt(large/small):'Singular'],['Block 2 error',shift?fmt(shift)+' mm':'Unidentified'],['Middle force error',shift?fmt(chain(stiffness)[1][1]*shift)+' mN':'Unidentified']]);
});
