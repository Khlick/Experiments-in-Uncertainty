import test from 'node:test';
import assert from 'node:assert/strict';
import {poisson,defects,processes,empirical,bound} from '../src/js/distribution-models.js';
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
