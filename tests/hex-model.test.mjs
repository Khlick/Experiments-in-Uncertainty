import test from 'node:test';
import assert from 'node:assert/strict';
import {intervalArea,horizontalDensity,width,height,layout,project,cellIndex,summarize,trial} from '../src/js/hex-model.js';

test('every layout has equal groups of complete cells with half-cell clearance',()=>{
  for(let n=1;n<=7;n++){
    const {cells,radius,pitch}=layout(n);
    for(let k=0;k<n;k++) assert.equal(cells.filter(c=>c.group===k).length,cells.length/n);
    for(const {x,y} of cells){
      assert.ok(Math.min(x,width-x)>=2*radius-1e-10);
      assert.ok(Math.min(y,height-y)>=pitch-1e-10);
    }
  }
});

test('replaying a stratified sequence keeps tallies aligned with the visible groups',()=>{
  for(let n=1;n<=7;n++){
    const grid=layout(n),counts=Array(n).fill(0),bins=Array(grid.cells.length).fill(0);
    for(let i=0;i<4200;i++){
      const u=(i+.5)/4200;
      const point=project(grid,{u,v:.5,dx:0,dy:0});
      bins[cellIndex(grid,{u,v:.5})]++;
      counts[point.cell.group]++;
    }
    const result=summarize(bins,grid);
    assert.deepEqual(counts,Array(n).fill(4200/n));
    assert.deepEqual(result.counts,counts);
    const mean=counts.reduce((s,c,k)=>s+k*c,0)/4200;
    assert.equal(result.mean,mean);
    assert.equal(result.variance,counts.reduce((s,c,k)=>s+(k-mean)**2*c,0)/4200);
  }
});

test('reject bounding box corners and keep all sampled centers inside their hexagons',()=>{
  const stream=[.1,.2,.99,.99,.5,.5];
  assert.deepEqual(trial(()=>stream.shift()),{u:.1,v:.2,dx:0,dy:0});
  let seed=17;
  const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
  for(let n=1;n<=7;n++){
    const grid=layout(n);
    for(let i=0;i<1000;i++){
      const {x,y,cell}=project(grid,trial(random));
      const dy=Math.abs(y-cell.y);
      assert.ok(dy<=grid.pitch/2);
      assert.ok(Math.abs(x-cell.x)<=grid.radius*(1-dy/grid.pitch));
    }
  }
});

test('imbalance changes group probabilities while preserving locations and all hits',()=>{
  for(let n=2;n<=7;n++){
    const initial=layout(n);
    const hits=initial.cells.map((_,i)=>i%11);
    const sample={u:.45,v:.8,dx:.1,dy:.3};
    const {x,y}=project(initial,sample);
    for(let tilt=-10;tilt<=10;tilt++){
      const grid=layout(n,tilt);
      const result=summarize(hits,grid);
      assert.equal(project(grid,sample).x,x);
      assert.equal(project(grid,sample).y,y);
      assert.equal(result.counts.reduce((s,v)=>s+v),hits.reduce((s,v)=>s+v));
      for(let k=0;k<n;k++){
        const size=grid.cells.filter(c=>c.group===k).length;
        assert.ok(size>0);
        assert.equal(result.mass[k],size/grid.cells.length);
      }
      assert.equal(Math.sign(result.mean-(n-1)/2),Math.sign(tilt));
      const variance=result.mass.reduce((s,p,k)=>s+p*(k-result.mean)**2,0);
      assert.ok(Math.abs(variance-result.variance)<1e-12);
    }
  }
});

test('position density integrates to one and matches vertical slices at every imbalance',()=>{
  for(let n=1;n<=7;n++){
    const curve=horizontalDensity(layout(n));
    let area=0;
    for(let i=1;i<curve.length;i++){
      const [a,h]=curve[i-1],[b,k]=curve[i];
      area+=(b-a)*(h+k)/2;
    }
    assert.ok(Math.abs(area-1)<1e-12);
    assert.ok(curve[2][0]<.4 && curve[3][0]>.6);
    for(const tilt of [-10,0,10]){
      const grid=layout(n,tilt);
      assert.deepEqual(horizontalDensity(grid),curve);
      const {pitch,radius,cells}=grid;
      for(let j=0;j<=100;j++){
        const u=j/100;
        const length=cells.reduce((s,c)=>s+pitch*Math.max(0,Math.min(1,2*(1-Math.abs(c.x-u*width)/radius))),0);
        const observed=length*width/(cells.length*1.5*radius*pitch);
        const i=curve.findIndex(([a])=>a>=u);
        const [a,h]=curve[i-1]??[-1,0],[b,k]=curve[i];
        assert.ok(Math.abs(observed-(h+(k-h)*(u-a)/(b-a)))<1e-10);
      }
    }
  }
});

test('interval probabilities include tapered edges and exclude the striped border',()=>{
  for(let n=1;n<=7;n++){
    const curve=horizontalDensity(layout(n));
    const [a]=curve[1],[b,peak]=curve[2];
    assert.equal(intervalArea(curve,0,a),0);
    assert.ok(Math.abs(intervalArea(curve,0,1)-1)<1e-12);
    assert.ok(Math.abs(intervalArea(curve,0,.5)-.5)<1e-12);
    assert.ok(Math.abs(intervalArea(curve,a,(a+b)/2)-(b-a)*peak/8)<1e-12);
    assert.ok(Math.abs(intervalArea(curve,.4,.6)-.2*peak)<1e-12);
    assert.ok(intervalArea(curve,0,.2)<intervalArea(curve,.4,.6));
  }
});
