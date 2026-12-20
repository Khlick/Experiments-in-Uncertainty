import {equation} from './roots.js';

export function customObjective(source){
  const dx=equation(source,'x'),dy=equation(source,'y');
  return (x,y)=>{
    const [v,u]=dx(x,y);
    return [v,u,dy(x,y)[1]];
  };
}

export function golden(f,a,b,tol,limit){
  if(!(a<b)) throw Error('Choose a left endpoint below the right endpoint.');
  const ratio=(Math.sqrt(5)-1)/2,rows=[];
  let u=b-ratio*(b-a),v=a+ratio*(b-a),fu=f(u),fv=f(v);
  for(let i=0;i<=limit;i++){
    if(![fu,fv].every(Number.isFinite)) throw Error('Objective undefined inside the interval.');
    const left=fu<=fv;
    const row={a,b,u,v,fu,fv,x:left?u:v,y:Math.min(fu,fv),calls:i+2};
    rows.push(row);
    if(b-a<=tol){row.status='Interval tolerance reached';break;}
    if(i===limit) break;
    if(left){
      b=v;v=u;fv=fu;u=b-ratio*(b-a);fu=f(u);
    }else{
      a=u;u=v;fu=fv;v=a+ratio*(b-a);fv=f(v);
    }
  }
  return rows;
}

// The expression evaluator provides the first derivative. Difference that
// derivative locally to estimate curvature for the quadratic approximation.
export function newtonMinimum(f,x,tol,limit){
  const rows=[];
  for(let i=0;i<=limit;i++){
    const [y,d]=f(x),h=1e-5*Math.max(1,Math.abs(x));
    const c=(f(x+h)[1]-f(x-h)[1])/(2*h);
    if(!Number.isFinite(y)) throw Error('Objective undefined at a trial point.');
    const row={x,y,d,c};
    rows.push(row);
    if(!Number.isFinite(d)||!Number.isFinite(c)){row.status='Undefined slope or curvature';break;}
    if(Math.abs(d)<=tol){
      row.status=c>0?'Small slope · positive curvature':c<0?'Small slope · negative curvature':'Inconclusive curvature';
      break;
    }
    if(Math.abs(c)<1e-12){row.status='Near-zero curvature';break;}
    row.next=x-d/c;
    if(!Number.isFinite(row.next)||!Number.isFinite(f(row.next)[0])){
      row.status='Next step leaves the domain';break;
    }
    x=row.next;
  }
  return rows;
}

export const landscapes={
  valley:(x,y)=>[x*x+6*y*y,2*x,12*y],
  wells:(x,y)=>[(x*x-2)**2+y*y+.4*x,4*x*(x*x-2)+.4,2*y],
  wifi:(x,y)=>{
    const a=Math.exp(-((x+1.4)**2+(y-.9)**2)/2);
    const b=1.4*Math.exp(-3*((x-1.2)**2+(y+1)**2));
    return [2-a-b,a*(x+1.4)+6*b*(x-1.2),a*(y-.9)+6*b*(y+1)];
  }
};
export function search(f,x,y,method,alpha,limit,seed=17){
  const rows=[];
  let best=Infinity;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return 6*seed/2**32-3;
  }
  for(let i=0;i<=limit;i++){
    const [cost,u,v]=f(x,y),norm=Math.hypot(u,v);
    if(!Number.isFinite(cost)||!Number.isFinite(norm)) throw Error('Undefined objective or gradient. Try another starting point.');
    best=Math.min(best,cost);
    const row={x,y,cost,best,norm};
    rows.push(row);
    if(method==='random'){x=random();y=random();continue;}
    if(norm<1e-5){row.status='Small gradient';break;}
    let step=alpha;
    if(method==='backtrack'){
      while(step>1e-12 && f(x-step*u,y-step*v)[0]>cost-.0001*step*norm**2) step/=2;
    }
    row.step=step;
    x-=step*u;y-=step*v;
    if(Math.max(Math.abs(x),Math.abs(y))>3){row.status='Next step leaves the map';break;}
  }
  return rows;
}

// Classroom model. Width and height in cm, displacement in mm.
export const deflection=(b,h)=>24/(b*h**3);
export function lightest(limit,allowance){
  const h=5,b=Math.max(1,allowance+24/(limit*(h-allowance)**3));
  return b>5?null:{b,h,area:b*h};
}
