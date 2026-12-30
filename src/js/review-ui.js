import {get} from './study-ui.js';
export function shortcuts(apply){
  for(const button of document.querySelectorAll('[data-example]')){
    button.onclick=()=>{
      const control=get(apply(button.dataset.example));
      control.focus({preventScroll:true});
      const panel=control.closest('.lab');
      panel.scrollIntoView({block:panel.offsetHeight>innerHeight?'start':'center',
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    };
  }
}
