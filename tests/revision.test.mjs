import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {parts} from '../src/js/contents.js';
import {check,fitNormal,normalRecords} from '../src/js/model-checks.js';
import {hotChance} from '../src/js/monte-model.js';
import {exact} from '../src/js/thermal-model.js';

test('A short cycle affects the absolute extreme differently from the long-delay statistic',()=>{
  const v=[0,5,5,5,5];
  const fit=fitNormal(v);
  assert.equal(check(v,fit,'upper'),.5);
  assert.equal(check(v,fit,'max'),2);
  assert.equal(check(v,{mu:5,sd:1},'max'),5);
  for (const a of Array.from({length:500},normalRecords(v,71))) {
    assert.ok(check(a,fitNormal(a),'max')<=2+1e-12);
  }
});

test('Worked checks for cooling, screening and repeated testing',()=>{
  assert.equal((100*hotChance).toFixed(2),'2.23');
  assert.ok(Math.abs(exact(60*hotChance)-90)<1e-12);
  assert.equal((100*8/(8+99)).toFixed(1),'7.5');
  assert.equal(Math.round(100*(1-.95**5)),23);
});

test('The reading map resolves to real lesson sections in book order',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
  const links=[
    'seeing-data.html#balance',
    'chance.html#mice',
    'distributions.html#math',
    'experiments.html#math',
    'units.html#math',
    'clt.html#math',
    'pay.html#math',
    'uncertainty.html#bootstrap',
    'snow.html#math',
    'comparisons.html#p-values',
    'decisions.html#stopping',
    'design.html#paired-test',
    'relationships.html#conditional',
    'grouping.html#math',
    'nonlinear.html#math',
    'prediction.html#math',
    'bayes.html#math',
    'checking.html#math',
    'fourier.html#autocorrelation',
    'welch.html#math',
    'fuji.html#math',
    'darkness.html#power',
    'photon.html#decide',
    'spatial.html#math',
    'image-bootstrap.html#shiftImage',
    'imaging.html#math',
    'clustering.html#shuffle',
    'calcium.html#stable',
    'computing.html#math',
    'precision.html#math',
    'interpolation.html#what-if',
    'differentiation.html#what-if',
    'integration.html#math',
    'linear-algebra.html#math',
    'least-squares.html#math',
    'roots.html#math',
    'optimization.html#convex',
    'cooling.html#math',
    'diffusion.html#math',
    'orbits.html#math',
    'monte-carlo.html#math',
    'mcmc.html#starts',
    'generalization.html#fleet',
    'trees.html#information',
    'classification.html#trade',
    'calibration.html#loss',
    'anomaly.html#queue',
    'deployment.html#memo',
  ];
  if(existsSync(new URL('../CONTENT_MAP.md',import.meta.url))){
    const local=[...read('CONTENT_MAP.md').matchAll(/\]\(([^)]+\.html#[^)]+)\)/g)];
    assert.deepEqual(local.map(x=>x[1]),links);
  }
  assert.deepEqual(links.map(x=>x.split('#')[0]),parts.flatMap(p=>p.chapters.flatMap(c=>c.lessons.map(l=>l.href))));
  for(const link of links) {
    const [file,id]=link.split('#');
    const page=read(file);
    assert.ok(page.includes('id="'+id+'"'),file);
    assert.ok(page.includes('id="sources"'),file);
  }
});

test('Published lessons expose their experiment and link to the next page',()=>{
  const lessons=parts.flatMap(part=>part.chapters.flatMap(chapter=>chapter.lessons));
  for(const [i,{href,experiment='explore'}] of lessons.entries()){
    const page=readFileSync(new URL('../'+href,import.meta.url),'utf8');
    assert.ok(page.includes('id="'+experiment+'"'),href);
    assert.doesNotMatch(page,/noindex|· Prototype/,href);
    const next=lessons[i+1];
    if(next)assert.ok(page.includes('href="'+next.href+'"')||page.includes('href="'+next.href+'#'),href);
  }
});

test('Splitting a simulation into batches preserves the random stream',()=>{
  const data=[1,3,8,9];
  const next=normalRecords(data,22);
  const first=Array.from({length:250},next);
  const second=Array.from({length:250},next);
  assert.deepEqual(first.concat(second),Array.from({length:500},normalRecords(data,22)));
  assert.notDeepEqual(first,second);
});

test('Static sliders after an output have an explicit label',()=>{
  for(const part of parts) for(const chapter of part.chapters) for(const {href} of chapter.lessons){
    const page=readFileSync(new URL('../'+href,import.meta.url),'utf8');
    for(const [,attrs,content] of page.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/g)){
      const input=content.match(/<output\b[\s\S]*?<input\b[^>]*\bid="([^"]+)"/);
      if(input) assert.ok(attrs.includes('for="'+input[1]+'"'),href+' '+input[1]);
    }
  }
});

test('Displayed equations are native MathML, including the live histogram example',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
  for(const part of parts) for(const chapter of part.chapters) for(const {href} of chapter.lessons){
    const html=read(href);
    for(const [,attrs,body] of html.matchAll(/<p class="formula"([^>]*)>([\s\S]*?)<\/p>/g)){
      if(href==='seeing-data.html' && attrs.includes('id="example"')){
        assert.match(read('src/js/geyser.js'),/get\('example'\)\.innerHTML\s*=\s*`<math>/);
        continue;
      }
      assert.match(body,/<math display="block"/,href);
      assert.equal(body.replace(/<math\b[^>]*>[\s\S]*?<\/math>/g,'').trim(),'',href);
    }
    for(const [svg] of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)){
      assert.doesNotMatch(svg,/<math\b/,href);
    }
  }
});

test('Each lesson preserves the challenge anchor and asks a specific question',()=>{
  const files=parts.flatMap(p=>p.chapters.flatMap(c=>c.lessons.map(l=>l.href)));
  for(const file of [...files,'lesson-template.html']){
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    assert.equal(html.match(/id="what-if"/g)?.length,1,file);
    assert.match(html,/<section id="what-if">\s*<small>What would change your mind\?<\/small>\s*<h2[^>]*>[^<]{15,}\?<\/h2>/,file);
  }
});
