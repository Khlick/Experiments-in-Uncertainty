import {response} from './study-model.js';
import {components,repeatedFits,backgrounds,average} from './generalization-model.js?v=2';
import {get,num,axes,listen} from './study-ui.js';
import {grid,path,line,dot,teal,orange} from './plot.js';
import {shortcuts} from './review-ui.js';

let curves=[],lastKey='';
let start=3040;
const fixed=v=>v.toFixed(3);
function renderFits(){
  const n=num('size'),sd=num('sd'),degree=get('shape').value;
  const key=[start,n,sd,degree].join('/');
  if(key!==lastKey){
    curves=repeatedFits(start,degree,n,sd,100);
    lastKey=key;
  }
  const fits=curves.slice(0,num('fits')),v=num('voltage');
  const {center,bias2,variance,noise,total}=components(fits,v,sd);
  const {x,y,ink}=axes([0,10],[-4,20],'Response (mV)','Input (V)');
  const domain=grid(.2,9.8,96);
  const trace=f=>domain.map(t=>[x(t),y(f(t))]);
  const band=fits.map(f=>path(trace(f),teal)).join('');
  const meanCurve=path(trace(t=>average(fits.map(f=>f(t)))),orange);
  const truth=path(trace(response),'currentColor').replace('<polyline','<polyline stroke-dasharray="6 4"');
  const guide=line(x(v),40,x(v),245,'currentColor','2 4');
  get('curves').innerHTML=ink+
    '<defs><clipPath id="sweepBounds"><rect x="66" y="40" width="390" height="205"/></clipPath></defs>'+
    '<g clip-path="url(#sweepBounds)"><g class="individual">'+band+'</g>'+truth+meanCurve+guide+'</g>'+
    dot(x(v),y(response(v)),5,'currentColor')+dot(x(v),y(center),3.5,orange);
  get('voltageOut').value=v+' V';
  get('sdOut').value=sd+' mV';
  get('fitsOut').value=fits.length;
  get('atInput').textContent='At '+v+' V';
  get('centers').textContent='True mean '+fixed(response(v))+' mV · Average prediction '+fixed(center)+' mV';
  get('components').innerHTML=[['Squared bias',bias2,orange],['Variance',variance,teal],['New reading noise',noise,'var(--crest)']]
    .map(([label,value,color])=>`<div>${label} <strong>${fixed(value)}</strong></div><div class="track"><span style="width:${100*value/(total||1)}%;background:${color}"></span></div>`).join('');
  get('total').textContent='Mean squared error · '+fixed(total)+' mV²';
}
export function alignSweeps(seed){
  start=seed;
  renderFits();
}
listen('voltage fits sd size shape',renderFits);
get('resetError').onclick=()=>{
  for(const id of ['voltage','fits','sd','size','shape'])get(id).value=get(id).getAttribute('value')||get(id).options[0].value;
  renderFits();
};

let reveal=false;
function pet({dog,grass,correct},i){
  const x=4+80*(i%5),y=4+40*Math.floor(i/5);
  const backdrop=grass?'<rect width="35" height="35" rx="5" fill="#b5d598"/><path d="M3 32l1-7 3 7 2-4m17 4 3-7 1 7 3-5" stroke="#46744a" fill="none"/>':
    '<rect width="35" height="35" rx="5" fill="#b2d6ec"/><path d="M0 17h35M17 0v35" stroke="#edf9ff"/>';
  const face=dog?'<path fill="#774331" d="M14 9Q2 3 3 22Q7 27 11 20L24 20Q29 27 32 22Q33 3 21 9Z"/><ellipse cx="17.5" cy="18" rx="10" ry="12" fill="#da9958"/><ellipse cx="17.5" cy="23" rx="7" ry="6" fill="#fff2d4"/>':
    '<path d="M6 5L14 10H21L29 5V20Q29 29 17.5 29T6 20Z" fill="#fffaf4"/><path d="M11 22l-8-2m8 4-8 1m21-3 8-2m-8 4 8 1" stroke="#46413e"/>';
  const miss=reveal&&!correct?'<circle cx="31" cy="4" r="6" fill="#a32224"/><path d="M28 1l6 6m0-6-6 6" stroke="white" stroke-width="1.8"/>':'';
  return `<g transform="translate(${x+18} ${y})">${backdrop}${face}<g fill="#302724"><circle cx="13" cy="17" r="1.6"/><circle cx="22" cy="17" r="1.6"/><path d="M15 21h5l-2.5 3Z"/></g>${miss}</g>`;
}
function scenes(){
  const a=num('trainShare'),b=num('testShare');
  const {train,test,grassDog,tileDog}=backgrounds(a,b);
  for(const [id,k,rows] of [['Train',a,train],['Test',b,test]]){
    get('pets'+id).innerHTML=rows.map(pet).join('');
    get('pets'+id).setAttribute('aria-label',k+' of 10 dogs on grass and '+k+' of 10 cats on tile');
    get(id.toLowerCase()+'ShareOut').value=k*10+'%';
  }
  const count=rows=>rows.filter(r=>r.correct).length;
  get('accuracy').textContent='Correct · '+count(train)+'/20 training · '+count(test)+'/20 new';
  get('revealRule').textContent=reveal?'Hide the rule':'Reveal the rule';
  const name=dog=>dog?'dog':'cat';
  get('rule').textContent=reveal?'Predict the most common training animal on each background. Ties go to dogs. Grass → '+name(grassDog)+'. Tile → '+name(tileDog)+'. Red crosses mark mistakes.':'What rule could achieve these results without seeing a single face?';
}
listen('trainShare testShare',scenes);
get('revealRule').onclick=()=>{reveal=!reveal;scenes();};
get('resetScenes').onclick=()=>{
  reveal=false;
  get('trainShare').value=get('testShare').value=9;
  scenes();
};
scenes();
shortcuts(name=>{
  if(name==='balanced'||name==='reverse'){
    get('trainShare').value=9;
    get('testShare').value=name==='balanced'?5:1;
    reveal=true;
    scenes();
    return 'testShare';
  }
  get('shape').value=['line','quiet'].includes(name)?'1':'9';
  get('size').value=name==='more'?100:25;
  get('voltage').value=9.8;
  get('sd').value=name==='quiet'?0:1;
  get('fits').value=100;
  renderFits();
  return 'shape';
});
