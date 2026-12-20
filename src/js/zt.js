import {cutoff} from './sampling.js';
import {gaussian,studentDensity} from './sampling.js';
import {get,slider,render} from './experiment-plots.js';
import {grid,line,label,path,orange,teal} from './plot.js';

function draw() {
  const n=slider('sizeT',''), s=slider('spreadT',' s'), level=+get('levelT').value/100;
  const t=studentDensity(n-1);
  const x=v=>240+35*v;
  let ink=line(30,220,450,220)+label(240,266,'Standardized distance from the mean');
  for(const v of grid(-6,6,6)) ink+=label(x(v),239,v);
  function reference(pdf,sd,color,name) {
    const c=cutoff(pdf,level), margin=c*sd/Math.sqrt(n);
    ink+=path(grid(-6,6,360).map(v=>[x(v),220-460*pdf(v)]),color);
    for(const sign of [-1,1]) ink+=line(x(sign*c),40,x(sign*c),220,color,'4 4');
    return name+' ±'+c.toFixed(3)+' → ['+(20-margin).toFixed(2)+', '+(20+margin).toFixed(2)+'] s';
  }
  const zText=reference(gaussian,5,teal,'Z');
  const tText=reference(t,s,orange,'t('+ (n-1) +')');
  render('pivots',ink,zText+' · '+tText);
}
get('pivots').oninput=draw;
draw();
