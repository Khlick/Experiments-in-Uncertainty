import {parts,formerChapters} from './contents.js?v=8';
import {dot, line, path, grid, label, orange, teal} from './plot.js';
import {normal} from './sampling.js';

import './ensemble.js';

const anatomy = document.querySelector('#anatomy');
document.querySelector('#explain').onclick = () => { anatomy.open = true; };
const atlas = document.querySelector('#atlas');
document.querySelector('#atlasOpen').onclick = () => atlas.showModal();

function axes(symbol) {
  let drawing = line(36,8,36,154) + line(36,154,348,154) + label(12,80,symbol,'middle','axis');
  for (let i = -3; i <= 3; i++) drawing += label(192+50*i,173,i);
  return drawing;
}
let cloud = axes('y');
for (let i = 0; i < 115; i++) {
  const x = 44 + 296 * Math.random();
  const y = 140 - .33*x + 16*normal();
  if (y > 6 && y < 150) cloud += dot(x,y,2.5);
}
cloud += line(44,125,340,28,orange);
function density(center,spread,color) {
  return path(grid(-3.1,3.1,100).map(z => [192+50*z,154-90/spread*Math.exp(-.5*((z-center)/spread)**2)]),color);
}

const illustrations = {
  learning: line(36,8,36,154)+line(36,154,348,154)
    +label(16,24,'1')+label(16,154,'0')+label(192,177,'x','middle','axis')
    +path(grid(44,340,100).map(x=>[x,147-130/(1+Math.exp((192-x)/32))]),orange)
    +[0,0,0,0,1,0,0,1,0,1,1,0,1,1,1,1].map((v,i)=>dot(48+i*19,147-130*v,4)).join(''),
  observation: cloud,
  'space-time': axes('t') + path(grid(44,340,120).map(x =>
    [x,87+32*Math.sin(x/21)+13*Math.sin(x/8)-.14*(x-192)]),teal)
    + line(44,108,340,66,orange,'6 4'),
  inference: axes('p') + density(0,1,teal) + density(0,.64,orange),
  computation: axes('y') + path(grid(44,340,100).map(x => [x,140-.004*(x-155)**2]),teal)
    + line(150,142,322,48,orange) + line(215,141,313,54,orange)
    + dot(245,107.6,4,orange) + dot(290,67.1,4,orange)
};

// Observations, a fitted relationship and alternative trajectories.
const observations=[1,2,3,5,4,3,2,2,1].map((n,i)=>
  Array.from({length:n},(_,j)=>dot(16+i*12,48-j*9,3.5)).join('')).join('');
const regression=line(8,47,124,9,orange)+[1,-5,7,-6,3,-9,2,7,-5,5,0].map(
  (d,i)=>dot(11+11*i,46-3.6*i+d,3)).join('');
const paths=[-2,-1,0,1,2].map(k=>path(grid(0,1,28).map(t=>
  [8+115*t,43-28*t+(9*k+10)*t*t]),k?teal:orange)).join('');
const icons=[observations,regression,paths+dot(8,43,4,orange)];
document.querySelectorAll('.method h3').forEach((heading,i) => {
  heading.insertAdjacentHTML('beforebegin',
    '<svg viewBox="0 0 132 56" aria-hidden="true">'+icons[i]+'</svg>');
});

const tiles = document.querySelector('.tiles');
const contents = document.querySelector('#contents');
let chapterNumber=0;
for (const part of parts) {
  const chart = illustrations[part.id] || axes('p') + density(0,1,teal);
  const entries = part.chapters.flatMap(c => c.lessons)
    .map(l => '<a href="'+l.href+'#'+(l.experiment || 'explore')+'">'+l.title+'</a>' +
      (l.href === 'photon.html' ? '<a href="photon.html#resonance">Stochastic resonance</a>' : '')).join('');
  document.querySelector('#atlasGrid').insertAdjacentHTML('beforeend',
    '<div><svg aria-hidden="true" viewBox="0 0 360 190">'+chart+'</svg><h3>'+part.title+'</h3>'+entries+'</div>');
  tiles.insertAdjacentHTML('beforeend', `
    <a href="#${part.id}">
      <svg viewBox="0 0 360 190" aria-hidden="true">${chart}</svg>
      <h3>${part.title}</h3><p>${part.question}</p>
    </a>`);
  const section = document.createElement('section');
  section.id = part.id;
  section.innerHTML = `<small>Part</small><h2>${part.title}</h2>`;
  for (const chapter of part.chapters) {
    chapterNumber++;
    const first = chapter.lessons[0];
    const heading = first
      ? `<a href="${first.href}">${chapter.title}</a>`
      : `<span>${chapter.title}</span>`;
    const links = chapter.lessons.length>1
      ? chapter.lessons.map((lesson,i) =>
          `<a href="${lesson.href}"><span>${chapterNumber}.${i+1}</span> ${lesson.title}</a>`).join('')
      : '';
    section.insertAdjacentHTML('beforeend', `
      <article id="${chapter.id}">
        <h3>${heading}</h3>
        <div><p>${chapter.question}</p>
          ${links ? `<nav class="subtopics" aria-label="${chapter.title}">${links}</nav>` : ''}
          ${first ? '' : '<span>Planned</span>'}
        </div>
      </article>`);
  }
  contents.append(section);
}
function followBookmark() {
  const id = location.hash.slice(1);
  if (id === anatomy.id) anatomy.open = true;
  if (id) document.getElementById(formerChapters[id] || id)?.scrollIntoView();
}
followBookmark();
window.addEventListener('hashchange',followBookmark);
