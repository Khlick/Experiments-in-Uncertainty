import {parts,formerChapters} from './contents.js';
import {dot, line, path, grid, label, orange, teal} from './plot.js';
import {normal} from './sampling.js';

const bell = document.querySelector('#bell');
function drawBell() {
  const counts = Array(41).fill(0);
  let within = 0, outside = 0;
  for (let i = 0; i < 400; i++) {
    const z = normal();
    if (Math.abs(z) <= 1) within++;
    const bin = Math.round(5 * z) + 20;
    if (counts[bin] !== undefined) counts[bin]++;
    else outside++;
  }
  document.querySelector('#bellCount').textContent =
    within+' of 400 between −1 and 1 before binning. We expect about 273 on average.'+
    (outside ? ' Outside the displayed bins: '+outside+'.' : '');
  const gap = Math.min(8.6, 270 / Math.max(...counts));
  let chart = line(12,300,608,300);
  for (let i = -4; i <= 4; i++) {
    const x = 310 + 70*i;
    chart += line(x,300,x,306) + label(x,324,i);
  }
  counts.forEach((count,i) => {
    for (let j = 0; j < count; j++) chart += dot(30+i*14,295-j*gap,gap*.39);
  });
  chart += path(grid(-4,4,200).map(z => [310+70*z,300-80/Math.sqrt(2*Math.PI)*gap*Math.exp(-z*z/2)]));
  bell.innerHTML = chart;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    bell.querySelectorAll('circle').forEach(circle => circle.animate(
      [{transform:'translateY(-34px)',opacity:0},{transform:'none',opacity:1}],
      {duration:300, delay:Math.random()*220,fill:'backwards'}));
  }
}
drawBell();
document.querySelector('#sample').onclick = drawBell;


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
  observation: cloud,
  'space-time': axes('t') + path(grid(44,340,120).map(x =>
    [x,87+32*Math.sin(x/21)+13*Math.sin(x/8)-.14*(x-192)]),teal)
    + line(44,108,340,66,orange,'6 4'),
  inference: axes('p') + density(0,1,teal) + density(0,.64,orange),
  computation: axes('y') + path(grid(44,340,100).map(x => [x,140-.004*(x-155)**2]),teal)
    + line(150,142,322,48,orange) + line(215,141,313,54,orange)
    + dot(245,107.6,4,orange) + dot(290,67.1,4,orange)
};

const tiles = document.querySelector('.tiles');
const contents = document.querySelector('#contents');
let chapterNumber=0;
for (const part of parts) {
  const chart = illustrations[part.id] || axes('p') + density(0,1,teal);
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
  if (id) document.getElementById(formerChapters[id] || id)?.scrollIntoView();
}
followBookmark();
window.addEventListener('hashchange',followBookmark);
