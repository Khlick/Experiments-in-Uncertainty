export const width=360, height=194;
const root=Math.sqrt(3);

export function layout(groups,imbalance=0){
  const perGroup=Math.round(16/groups);
  const columns=groups*perGroup;
  // Allow half a cell on each side and half a row for the stagger.
  const across=1.5*(columns-1)+4;
  const rows=Math.max(1,Math.round(height*across/(width*root)-1.5));
  const radius=Math.min(width/across,height/((rows+1.5)*root));
  const pitch=radius*root;
  const x0=(width-(columns-1)*1.5*radius)/2;
  const y0=(height-(rows-.5)*pitch)/2;
  // Shift interior boundaries by a quadratic amount. Endpoints stay fixed.
  // Rounding cumulative boundaries assigns every whole cell exactly once.
  const ends=Array.from({length:groups},(_,k)=>{
    const q=(k+1)/groups;
    return Math.round(columns*rows*(q-.65*(imbalance/10)*q*(1-q)));
  });
  const sizes=ends.map((end,i)=>end-(ends[i-1]??0));
  const cells=Array.from({length:columns*rows},(_,i)=>{
    const col=Math.floor(i/rows);
    return {x:x0+col*1.5*radius,y:y0+(i%rows+(col%2)/2)*pitch,
      group:ends.findIndex(end=>i<end)};
  });
  return {groups,columns,rows,radius,pitch,cells,sizes};
}

// Uniform column and row ranks let us replay the same trial at a new scale.
// Reject the four corners of a unit hexagon's bounding rectangle.
export function trial(random=Math.random){
  const u=random(),v=random();
  let dx,dy;
  do {
    dx=2*random()-1;
    dy=root*(random()-.5);
  } while(Math.abs(dx)+Math.abs(dy)/root>1);
  return {u,v,dx,dy};
}

export function cellIndex(grid,{u,v}){
  return Math.floor(u*grid.columns)*grid.rows+Math.floor(v*grid.rows);
}

export function project(grid,sample){
  const cell=grid.cells[cellIndex(grid,sample)];
  return {cell,x:cell.x+grid.radius*sample.dx,y:cell.y+grid.radius*sample.dy};
}

export function summarize(tallies,grid){
  const counts=Array(grid.groups).fill(0);
  const mass=grid.sizes.map(size=>size/grid.cells.length);
  let sum=0,squares=0;
  grid.cells.forEach(({group},i)=>{
    counts[group]+=tallies[i];
    sum+=group;
    squares+=group*group;
  });
  const mean=sum/grid.cells.length;
  const variance=(squares*grid.cells.length-sum*sum)/grid.cells.length**2;
  return {counts,mass,mean,variance};
}

// The sloping sides of adjacent columns complement each other. Only
// the two exposed ends taper, each over half a radius in ruler units.
export function horizontalDensity(grid){
  const {radius,cells,columns}=grid;
  const a=(cells[0].x-radius)/width;
  const b=a+radius/(2*width);
  const peak=width/(1.5*columns*radius);
  return [[0,0],[a,0],[b,peak],[1-b,peak],[1-a,0],[1,0]];
}

// Integrate each linear segment clipped to the selected interval.
export function intervalArea(curve,lo,hi){
  let area=0;
  for(let i=1;i<curve.length;i++){
    const [a,h]=curve[i-1],[b,k]=curve[i];
    const left=Math.max(lo,a),right=Math.min(hi,b);
    if(right<=left) continue;
    const at=u=>h+(k-h)*(u-a)/(b-a);
    area+=(right-left)*(at(left)+at(right))/2;
  }
  return Math.min(1,area);
}
