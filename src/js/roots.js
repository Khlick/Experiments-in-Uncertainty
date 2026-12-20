// Parse a small arithmetic grammar. Each node returns [value, derivative].
const functions={
  sin:[Math.sin,Math.cos],cos:[Math.cos,x=>-Math.sin(x)],
  exp:[Math.exp,Math.exp],log:[Math.log,x=>1/x],
  sqrt:[Math.sqrt,x=>.5/Math.sqrt(x)]
};
export function equation(source,partial=null){
  const tokens=source.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/gi)??[];
  if(!tokens.length || tokens.length>100) throw Error('Enter a shorter equation in x.');
  let i=0;
  function expression(min=0){
    const token=tokens[i++];
    let left;
    if(token==='x') left=x=>[x,partial==='y'?0:1];
    else if(token==='y' && partial) left=(_,y)=>[y,partial==='y'?1:0];
    else if(token==='pi') left=()=>[Math.PI,0];
    else if(Number.isFinite(Number(token))) left=()=>[Number(token),0];
    else if(token==='-' || token==='+'){
      const arg=expression(3);
      left=(x,y)=>arg(x,y).map(v=>token==='-'?-v:v);
    }else if(token==='(' || Object.hasOwn(functions,token)){
      if(token!=='(' && tokens[i++]!=='(') throw Error('Use parentheses after a function.');
      const arg=expression();
      if(tokens[i++]!==')') throw Error('Check the parentheses.');
      if(token==='(') left=arg;
      else left=(x,y)=>{
        const [a,b]=arg(x,y),[f,d]=functions[token];
        return [f(a),d(a)*b];
      };
    }else throw Error('Expected a number, x or a function.');
    while(true){
      const op=tokens[i],power={'+':1,'-':1,'*':2,'/':2,'^':4}[op];
      if(typeof power!=="number" || power<min) break;
      i++;
      const first=left,second=expression(power+(op==='^'?0:1));
      left=(x,y)=>{
        const [a,u]=first(x,y),[b,v]=second(x,y);
        if(op==='+') return [a+b,u+v];
        if(op==='-') return [a-b,u-v];
        if(op==='*') return [a*b,u*b+a*v];
        if(op==='/') return [a/b,(u*b-a*v)/(b*b)];
        return [a**b,v===0?(b===0?0:b*a**(b-1)*u):a**b*(v*Math.log(a)+b*u/a)];
      };
    }
    return left;
  }
  const f=expression();
  if(i!==tokens.length) throw Error('Check the expression. Use * for multiplication.');
  return f;
}

export const examples=[
  ['Robot velocity','6 - 0.8*x - 0.3*x^2',2,5],
  ['Exponential','exp(-x) - x',0,1],
  ['Cosine','cos(x) - x^2',0,1],
  ['Three crossings','x^3 - x',.45,1.4],
  ['Repeated root','(x - 1)^2',0,2],
  ['Two-cycle','x^3 - 2*x + 2',0,-2],
  ['Flat tangent','x^3 - 1',0,2],
  ['Small step','exp(200*x) + 1',.1,0],
  ['No real root','x^2 + 1',1,-1]
];

// Store the geometry of the update that produced each estimate.
export function solve(f,method,a,b,{tol=1e-6,limit=40,rule='both'}={}){
  const rows=[];
  const end=status=>({rows,status});
  const bisect=method==='bisect',secant=method==='secant';
  if(![a,b].every(Number.isFinite)) return end('Enter finite starting values');
  if(bisect && a>b) [a,b]=[b,a];
  let x=secant?b:a,old=a;
  if(bisect){
    const fa=f(a)[0],fb=f(b)[0];
    if(![fa,fb].every(Number.isFinite)) return end('Undefined endpoint');
    if(!fa || !fb) x=!fa?a:b;
    else if(Math.sign(fa)===Math.sign(fb)) return end('No sign change · try another bracket');
    else x=a+(b-a)/2;
  }
  let construction;
  for(let i=0;i<=limit;i++){
    const [y,slope]=f(x);
    if(!Number.isFinite(y)||!Number.isFinite(x)) return end('Outside the function domain or numeric range');
    const dx=i?Math.abs(x-rows.at(-1).x):null;
    const width=bisect?(b-a)/2:null;
    rows.push({x,y,dx,width,a,b,construction});
    if(y===0) return end('Computed zero');
    const small=(width??dx)!==null && (width??dx)<=tol;
    const residual=Math.abs(y)<=tol;
    if((rule==='residual'?residual:rule==='step'?small:small&&residual))
      return end(small && residual?'Both tests passed':residual?'Residual test passed':'Step test only · check the residual');
    if(!bisect && dx===0) return end('Stalled · residual remains');
    if(!bisect && i>=2 && rows[i-2].x===x) return end('Two-cycle detected');
    if(i===limit) break;
    if(bisect){
      if(x===a || x===b) return end('No representable midpoint');
      if(Math.sign(f(a)[0])===Math.sign(y)) a=x;
      else b=x;
      x=a+(b-a)/2;
    }else{
      const older=secant?f(old)[0]:null;
      const m=secant?(y-older)/(x-old):slope;
      if(!Number.isFinite(m)) return end('Undefined slope · check starting values');
      if(m===0) return end(secant?'Horizontal secant':'Horizontal tangent');
      construction={x,y,m,old:secant?old:null};
      old=x;
      x-=y/m;
    }
  }
  return end('Iteration limit reached');
}

export function basin(x){
  for(let i=0;i<=50;i++){
    for(const root of [-1,0,1]) if(Math.abs(x-root)<1e-7) return {root,i};
    const m=3*x*x-1;
    if(!m || !Number.isFinite(x)) break;
    x-=(x**3-x)/m;
  }
  return {root:null,i:50};
}
