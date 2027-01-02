import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {gap} from '../src/js/rod/disc-state.js';

const file=name=>readFileSync(new URL('../src/data/rod/'+name,import.meta.url));
const info=JSON.parse(file('structures.json'));
const data=id=>JSON.parse(gunzipSync(file(id+'.bin')));

test('structural assets have proper rotations, intact triangles and resolved Cα segments',()=>{
  assert.equal(Object.keys(info).length,13);
  for(const [id,meta] of Object.entries(info)){
    const [[a,b,c],[d,e,f],[g,h,i]]=meta.rotation;
    assert.ok(Math.abs(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)-1)<1e-6,id);
    assert.match(meta.doi,/^10\./);
    const model=data(id);
    assert.deepEqual(model.ligands.map(l=>l.id),meta.ligands);
    assert.deepEqual(model.parts.map(p=>p.chain),Object.keys(meta.chains));
    for(const p of model.parts){
      assert.ok(p.v.length>0&&p.v.length%3===0&&p.f.length%3===0);
      assert.ok(p.f.every(n=>Number.isInteger(n)&&n>=0&&n*3<p.v.length));
      assert.equal(p.traces.reduce((n,t)=>n+t.length/3,0),meta.chains[p.chain].count);
      for(const t of p.traces)for(let j=3;j<t.length;j+=3){
        const distance=Math.hypot(t[j]-t[j-3],t[j+1]-t[j-2],t[j+2]-t[j-1])/100;
        assert.ok(distance<=.47,id+' spans a gap');
      }
    }
  }
});

test('CNG ligands face cytoplasm and three channel structures share in-plane orientation',()=>{
  for(const id of ['7rh9','7rhh','7rhi']){
    const {parts,ligands}=data(id);
    assert.equal(parts.length,4);
    assert.equal(ligands.length,id==='7rh9'?0:4);
    for(const l of ligands){
      assert.equal(l.id,'PCG');
      assert.ok(l.atoms.filter((_,i)=>i%3===1).every(y=>y<0));
    }
    assert.ok(parts[0].traces[0][0]>300);
  }
  const gt=data('6oy9');
  assert.ok(gt.parts[0].traces[0][1]>0);
  assert.ok(gt.parts.slice(1).every(p=>p.traces[0][1]<0));
});

test('tilted Gα–PDE6 envelope fits between the modeled discs without scaling',()=>{
  const {parts}=data('7jsn');
  assert.equal(parts.length,6);
  for(const {v} of parts)for(let i=0;i<v.length;i+=3){
    const y=.46+(v[i+1]*.5-v[i+2]*Math.sin(Math.PI/3))/100;
    assert.ok(Math.abs(y)<gap/2);
  }
});

test('published rod viewer cites each assembly and fits the optional asset budget',()=>{
  const page=readFileSync(new URL('../darkness.html',import.meta.url),'utf8');
  const extra=JSON.parse(file('extra.json'));
  let bytes=file('structures.json').length+file('extra.json').length;
  for(const id of ['2pbi','q02846','o60721']){
    bytes+=file(id+'.bin').length;
    const source=id==='2pbi'?'www.rcsb.org/structure/':'alphafold.ebi.ac.uk/entry/';
    assert.ok(page.includes(source+id.toUpperCase()));
    assert.ok(extra[id].chains);
  }
  for(const id of Object.keys(info)){
    bytes+=file(id+'.bin').length;
    assert.ok(page.includes('https://www.rcsb.org/structure/'+id.toUpperCase()+'"'),id);
  }
  assert.ok(bytes<40_000_000);
  assert.ok(!page.includes('.plans/'));
  for(const id of ['explore','power','molecules','sources','rodViewer','rodLab','rodPSD','molecularLab']){
    assert.equal(page.split('id="'+id+'"').length,2,id);
  }
});
