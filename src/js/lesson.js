import './inference-footer.js';
import {parts} from './contents.js?v=8';

const trail = document.querySelector('#trail');
for (const part of parts) {
  const chapter = part.chapters.find(item => item.lessons.some(
    lesson => new URL(lesson.href,document.baseURI).pathname === location.pathname
  ));
  if (chapter) {
    trail.textContent = part.title+'  /  '+chapter.title;
    trail.href = './#'+chapter.id;
    for (const link of document.querySelectorAll('[data-back]')) link.href = trail.href;
    break;
  }
}


// Keep previously shared links to relocated experiments usable.
const moved = {
  'photon.html': {power:'darkness.html#power',rodPSD:'darkness.html#rodPSD',rodLab:'darkness.html#rodLab'},
  'relationships.html': {information:'nonlinear.html#information'},
  'chance.html': {monty:'bayes.html#monty',bayes:'bayes.html#screening'},
  'comparisons.html': Object.fromEntries(['boot','jack','intervals','coverage','math'].map(
    id=>[id,'uncertainty.html#'+id]
  ))
};
const destination = moved[location.pathname.split('/').pop()]?.[location.hash.slice(1)];
if (typeof destination==='string') location.replace(destination);

if(document.querySelector('main.motion')) import('./step-motion.js').then(m=>m.enableMotion());
