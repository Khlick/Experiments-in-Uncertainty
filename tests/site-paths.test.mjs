import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {parts} from '../src/js/contents.js';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const pages=readdirSync(root).filter(f=>f.endsWith('.html'));
const paths=new Set(readdirSync(root));
for(const dir of ['images','css','js','data']){
  const base='src/'+dir+'/';
  for(const file of readdirSync(new URL(base,root),{recursive:true})){
    paths.add(base+file.replaceAll('\\','/'));
  }
}
test('lesson navigation and asset paths match the published file names including case',()=>{
  for(const part of parts) for(const chapter of part.chapters) for(const lesson of chapter.lessons){
    assert.ok(pages.includes(lesson.href),lesson.href);
  }
  for(const file of pages){
    for(const [,url] of read(file).matchAll(/(?:src|href)="([^"]+)"/g)){
      if(/^(https?:|mailto:|#)/.test(url)) continue;
      const path=url.split(/[?#]/)[0].replace(/^\.\//,'');
      assert.ok(!path||paths.has(path),file+' → '+url);
    }
  }
});
test('module imports resolve in the scripts directory',()=>{
  for(const file of paths){
    if(!file.endsWith('.js')) continue;
    for(const [,name] of read(file).matchAll(/(?:from|import)\s*(?:\(\s*)?['"](\.\.?\/[^'"]+)['"]/g)){
      const resolved=new URL(name,new URL(file,root));
      const path=decodeURIComponent(resolved.pathname.slice(root.pathname.length));
      assert.ok(resolved.href.startsWith(root.href)&&paths.has(path),file+' → '+name);
    }
  }
});
