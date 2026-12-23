// One position per predicted reading. Density and counts share the same
// vertical scale (expected number in a bin of this width).
const left=40, width=540, floor=250, bins=18, dx=width/bins;
export function crestPlot(values) {
  const n=values.length;
  const mean=values.reduce((a,b)=>a+b)/n;
  const sd=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/(n-1));
  const h=1.06*sd*n**(-.2);
  const span=Math.max(...values.map(v=>Math.abs(v-mean)))+1.6*h;
  const px=v=>left+width*(.5+(v-mean)/(2*span));
  const bandwidth=width*h/(2*span);
  const counts=Array(bins).fill(0);
  const pts=values.map((v,i)=>{
    const raw=px(v), bin=Math.floor((raw-left)/dx);
    const angle=i*2.39996;
    return {raw,bin,rank:counts[bin]++,vx:Math.cos(angle),vy:Math.sin(angle)};
  });
  const density=Array.from({length:width+1},(_,j)=>
    dx/(bandwidth*Math.sqrt(2*Math.PI))*
    pts.reduce((s,p)=>s+Math.exp(-.5*((left+j-p.raw)/bandwidth)**2),0));
  const unit=214/Math.max(...counts,...density);
  const roof=x=>floor-unit*density[Math.min(width,Math.max(0,Math.round(x-left)))];
  const radius=Math.min(3.6,.43*unit);
  for(const p of pts){
    p.cx=left+(p.bin+.5)*dx;
    p.cy=floor-unit*(p.rank+.5);
    p.x=p.raw;
    p.y=floor-(floor-roof(p.x))*(p.rank+.5)/counts[p.bin];
  }
  // Reflect off the local tangent to the density curve and the baseline.
  function confine(p) {
    const gap=2*radius+1;
    while(floor-roof(p.x)<gap && Math.abs(p.x-310)>1) p.x+=Math.sign(310-p.x);
    if(p.y>floor-radius){p.y=floor-radius;p.vy=-Math.abs(p.vy);}
    const top=roof(p.x)+radius;
    if(p.y<top){
      p.y=top;
      const slope=(roof(p.x+1)-roof(p.x-1))/2;
      const speed=(p.vy-slope*p.vx)/(1+slope*slope);
      if(speed<0){p.vx+=2*speed*slope;p.vy-=2*speed;}
    }
  }
  pts.forEach(confine);
  const advance=distance=>advanceGas(pts,radius,confine,distance);
  return {pts,radius,advance,mean,span,outline(ctx,melt,color){
    ctx.beginPath();
    ctx.moveTo(left,floor);
    for(let i=0;i<bins;i++){
      const bar=floor-unit*counts[i];
      for(let j=0;j<=dx;j++){
        const x=left+i*dx+j;
        ctx.lineTo(x,bar+(roof(x)-bar)*melt);
      }
    }
    ctx.lineTo(left+width,floor);
    ctx.closePath();
    ctx.strokeStyle=ctx.fillStyle=color;
    ctx.lineWidth=1.7;
    ctx.save();ctx.globalAlpha*=.08;ctx.fill();ctx.restore();ctx.stroke();
    if(melt<1){
      ctx.globalAlpha*=.45*(1-melt);
      ctx.beginPath();
      counts.forEach((c,i)=>ctx.rect(left+i*dx,floor,dx,-c*unit));
      ctx.stroke();
    }
  }};
}

export function advanceGas(pts,radius,confine,distance) {
  const steps=Math.ceil(distance/2);
  for(let k=0;k<steps;k++){
    for(const p of pts){
      p.x+=p.vx*distance/steps;p.y+=p.vy*distance/steps;
      confine(p);
    }
    // Equal masses exchange their normal velocities in an elastic collision.
    for(let i=0;i<pts.length;i++){
      const a=pts[i];
      for(let j=0;j<i;j++){
        const b=pts[j], u=a.x-b.x,v=a.y-b.y;
        if(Math.abs(u)>2*radius||Math.abs(v)>2*radius)continue;
        const d=Math.hypot(u,v);
        if(!d||d>=2*radius)continue;
        const nx=u/d,ny=v/d,overlap=radius-d/2;
        a.x+=nx*overlap;a.y+=ny*overlap;b.x-=nx*overlap;b.y-=ny*overlap;
        const impulse=Math.min(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny);
        a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
      }
      confine(a);
    }
  }
  pts.forEach(confine);
}
