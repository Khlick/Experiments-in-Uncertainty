const get=id=>document.getElementById(id);
export function playback(id,render,interval=950,stride=1){
  const root=get(id),bar=root.querySelector('.bar');
  bar.insertAdjacentHTML('afterbegin','<button class="primary">Play</button><button>Previous</button><button>Next</button><button>Finish</button><button>Restart</button><label>Speed <input type="range" min=".25" max="4" step=".25" value="1"><output>1×</output></label>');
  const [play,prev,next,finish,restart]=bar.querySelectorAll('button');
  const rate=bar.querySelector('input');
  rate.dataset.speed='';
  rate.oninput=()=>rate.nextElementSibling.value=rate.value+'×';
  let timer,index=0,max=0;
  function stop(){clearTimeout(timer);timer=null;play.textContent='Play';}
  function show(i){
    index=i;
    prev.disabled=!index;
    next.disabled=finish.disabled=index===max;
    play.disabled=!max;
    if(index===max) stop();
    render(index);
  }
  function advance(){
    timer=setTimeout(()=>{show(Math.min(max,index+stride));if(timer) advance();},interval/Number(rate.value));
  }
  play.onclick=()=>{
    if(timer){stop();return;}
    if(index===max) show(0);
    play.textContent='Pause';advance();
  };
  prev.onclick=()=>{stop();show(Math.max(0,index-stride));};
  next.onclick=()=>{stop();show(Math.min(max,index+stride));};
  finish.onclick=()=>{stop();show(max);};
  restart.onclick=()=>{stop();show(0);};
  document.addEventListener('visibilitychange',stop);
  return (last,start=0)=>{stop();max=Math.max(0,last);show(Math.min(max,start));};
}
