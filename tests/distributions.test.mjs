import test from 'node:test';
import assert from 'node:assert/strict';
import {arrivalDensity,arrivalSurvival,remaining,rodBins,addRod,measureRod,poisson,defects,processes,empirical,bound} from '../src/js/distribution-models.js';
import {average} from '../src/js/runs.js';
import {machines} from '../src/js/inference.js';

function close(actual,expected) {
  assert.ok(Math.abs(actual-expected)<1e-8,actual+' differs from '+expected);
}

test('rod counts and first gap describe the same clean event',()=>{
  const p = poisson(2,60);
  close(p[0],.1353352832366);
  close(p[5],.0360894088631);
  close(p.reduce((s,v)=>s+v,0),1);
  close(p.reduce((s,v,k)=>s+v*k,0),2);
  close(p.reduce((s,v,k)=>s+v*(k-2)**2,0),2);
  const rod = defects(.2,()=>1-Math.exp(-1.2));
  assert.equal(rod.length,3);
  rod.forEach((x,i)=>close(x,6*(i+1)));
  for(const cut of [1,5,7,10,15]) assert.equal(rod.filter(x=>x<=cut).length===0,rod[0]>cut);
  assert.deepEqual(defects(.2,()=>.999),[]);
});

test('tolerance probabilities, density scaling, support and ties',()=>{
  const {Normal,Uniform} = processes;
  for(const model of [Normal,Uniform]) close(model.cdf(0),.5);
  close(Normal.cdf(10),.8413447460685);
  close(Normal.cdf(20),.97724986805);
  close(Uniform.cdf(10),.78867513459);
  close(Uniform.cdf(-20),0);
  close(Uniform.cdf(20),1);
  close(Uniform.pdf(0)*2*bound,1);
  close(Normal.pdf(0)*10,.3989422804);
  assert.equal(empirical([-1,0,0,1],0),3);
});

test('machine spread can change independently of mean',()=>{
  for(const sd of [1,2,5,7]) {
    const [a,row,c] = machines(3,5,sd);
    close(average(a),17);
    close(average(c),23);
    close(a.reduce((s,t)=>s+(t-17)**2,0)/32,25);
    close(average(row),20);
    close(row.reduce((s,t)=>s+(t-20)**2,0)/32,sd**2);
  }
});

test('every inspection contributes to both histograms including overflow and exact cut boundaries',()=>{
  const rods=[[],[.5,4],[10,12],[10.1],[20],Array.from({length:18},(_,i)=>(i+1)/20)];
  for(let cut=1;cut<=15;cut+=.5){
    const bins=rodBins();
    rods.forEach(rod=>addRod(bins,measureRod(rod,cut)));
    const sum=a=>a.reduce((x,y)=>x+y,0);
    assert.equal(sum(bins.counts),rods.length);
    assert.equal(sum(bins.gaps),rods.length);
    assert.equal(bins.counts[0],sum(bins.gaps.slice(cut*2)));
    assert.equal(bins.counts[15],1);
    assert.equal(bins.gaps[40],1);
    assert.equal(bins.gaps[39],1);
  }
});

test('kth defect and count agree at cut boundaries and beyond the inspected rod',()=>{
  for(const k of [1,2,3,4,5]){
    for(const rod of [[],[1,3,8,10,20],[.5,1,1.1,1.7,2]]){
      for(const cut of [1,3,10,15]){
        const m=measureRod(rod,cut,k);
        assert.equal(m.count<k,m.distance>cut);
        assert.equal(m.bin>=2*cut,m.count<k);
        assert.equal(m.bin===40,rod.length<k);
      }
    }
    // Numerical integration over the visible region plus the censored tail.
    let area=0;
    for(let i=0;i<20000;i++) area+=arrivalDensity(.2,(i+.5)/1000,k)/1000;
    close(area+arrivalSurvival(.2,20,k),1);
  }
  close(arrivalSurvival(.2,10,2),3*Math.exp(-2));
  assert.ok(arrivalSurvival(.1,1,5)<1);
});

test('residual survival forgets age only at constant hazard',()=>{
  for(const age of [0,500,2000]) close(remaining(age,500,1),Math.exp(-.5));
  close(remaining(1000,500,2),Math.exp(-1.25));
  assert.ok(remaining(1000,500,.5)>remaining(0,500,.5));
  assert.ok(remaining(1000,500,2)<remaining(0,500,2));
  close(remaining(1500,0,2.5),1);
});

test('centered lognormal coating has a lower bound, zero mean and variance 100',()=>{
  const m=processes.Multiplicative;
  close(m.cdf(-20),0);
  close(m.pdf(-21),0);
  close(m.cdf(20/Math.sqrt(1.25)-20),.5);
  const moments=[0,0,0];
  for(let i=0;i<50000;i++){
    const x=-20+(i+.5)*.04;
    const mass=.04*m.pdf(x);
    for(let k=0;k<=2;k++) moments[k]+=mass*x**k;
  }
  close(moments[0],1);
  close(moments[1],0);
  close(moments[2],100);
});
