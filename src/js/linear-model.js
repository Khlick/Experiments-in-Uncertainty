export const stiffness=[2.75,2.75,1,1.25];
export const loads=[5,2,-3];
export function chain([l,a,b,r]){
  return [[l+a,-a,0],[-a,a+b,-b],[0,-b,b+r]];
}
export const inner=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
export const multiply=(A,x)=>A.map(row=>inner(row,x));
export const residual=(A,x,b)=>multiply(A,x).map((v,i)=>b[i]-v);
const copy=A=>A.map(row=>row.slice());
const identity=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));

export function factor(A,pivot=true){
  const n=A.length,L=identity(n),U=copy(A),order=A.map((_,i)=>i),ops=[];
  for(let k=0;k<n;k++){
    let p=k;
    if(pivot) for(let i=k+1;i<n;i++) if(Math.abs(U[i][k])>Math.abs(U[p][k])) p=i;
    if(U[p][k]===0) return {ops,error:pivot?'Singular matrix':'Zero pivot · enable pivoting'};
    if(p!==k){
      [U[p],U[k]]=[U[k],U[p]];
      [order[p],order[k]]=[order[k],order[p]];
      for(let j=0;j<k;j++) [L[p][j],L[k][j]]=[L[k][j],L[p][j]];
      ops.push({k,i:p,swap:true,U:copy(U)});
    }
    for(let i=k+1;i<n;i++){
      if(U[i][k]===0) continue;
      const m=U[i][k]/U[k][k];
      L[i][k]=m;
      U[i][k]=0;
      for(let j=k+1;j<n;j++) U[i][j]-=m*U[k][j];
      ops.push({k,i,m,U:copy(U)});
    }
  }
  return {L,U,order,ops};
}

export function back(U,d){
  const x=Array(U.length).fill(0);
  for(let i=x.length-1;i>=0;i--){
    let v=d[i];
    for(let j=i+1;j<x.length;j++) v-=U[i][j]*x[j];
    x[i]=v/U[i][i];
  }
  return x;
}
export function solve({L,U,order},f){
  const d=order.map(i=>f[i]);
  for(let i=1;i<d.length;i++) for(let j=0;j<i;j++) d[i]-=L[i][j]*d[j];
  return back(U,d);
}
export function iterate(A,f,sequential,steps=36){
  const rows=[];
  let x=f.map(()=>0);
  for(let k=0;k<=steps;k++){
    rows.push({x,norm:Math.hypot(...residual(A,x,f))});
    const next=x.slice();
    for(let i=0;i<x.length;i++){
      const row=A[i];
      next[i]+=(f[i]-inner(row,sequential?next:x))/row[i];
    }
    x=next;
  }
  return rows;
}

// Givens rotations eliminate the entries below the diagonal while
// applying the same orthogonal transformations to the observations.
export function leastSquares(A,b){
  const R=copy(A),d=b.slice(),n=A[0].length;
  for(let j=0;j<n;j++){
    for(let i=j+1;i<R.length;i++){
      const h=Math.hypot(R[j][j],R[i][j]);
      if(!h) continue;
      const c=R[j][j]/h,s=R[i][j]/h;
      const rotate=(u,v)=>[c*u+s*v,-s*u+c*v];
      for(let k=j;k<n;k++) [R[j][k],R[i][k]]=rotate(R[j][k],R[i][k]);
      [d[j],d[i]]=rotate(d[j],d[i]);
    }
    if(Math.abs(R[j][j])<=Number.EPSILON*Math.hypot(...A.map(row=>row[j]))*A.length) return null;
  }
  return back(R.slice(0,n),d);
}
export function calibration(points){
  const A=points.map(([x])=>[1,x]),b=points.map(p=>p[1]);
  const x=points.map(p=>p[0]),sum=x.reduce((s,v)=>s+v,0);
  const F=factor([[x.length,sum],[sum,inner(x,x)]]);
  const normal=F.error?null:solve(F,[b.reduce((s,v)=>s+v,0),inner(x,b)]);
  const qr=leastSquares(A,b);
  const center=sum/x.length;
  const centered=leastSquares(x.map(v=>[1,v-center]),b);
  return {qr,normal,centered,center};
}
