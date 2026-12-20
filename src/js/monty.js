import {openDoor} from './probability.js';
const get = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const pct = (x,digits=1) => (100*x).toFixed(digits)+'%';
const rate = (wins,n) => n ? pct(wins/n,2) : '—';
const set = (id,text) => {get(id).textContent = text;};

function monty() {
  const doors = [0,1,2].map(i=>{
    const door=document.createElement('button');
    door.onclick=()=>choose(i);
    get('doors').append(door);
    return door;
  });
  const randomDoor = () => Math.floor(Math.random()*3);
  let prize, pick, open, rounds=0, wins=0;
  function score() {
    set('rounds',fmt(rounds)+(rounds===1?' completed round':' completed rounds'));
    for (const [id,k] of [['stay',rounds-wins],['switch',wins]]) {
      set(id+'Rate',rate(k,rounds));
      get(id+'Bar').value=rounds ? k/rounds : 0;
    }
    set('assessment',rounds ? fmt(wins)+' wins in '+fmt(rounds)+' rounds ('+rate(wins,rounds)+'). The model predicts 66.67%. The standard deviation of the win fraction over repeated runs of this size is '+(100*Math.sqrt(2/(9*rounds))).toFixed(2)+' percentage points.' : 'Complete a round to compare the observed win rate with the model.');
  }
  function display(done=false) {
    doors.forEach((door,i)=>{
      const state = done ? (i===prize?'Prize':'Empty') : i===open?'Empty':i===pick?'Your pick':'Closed';
      door.innerHTML='<strong>'+(i+1)+'</strong>'+state;
      door.classList.toggle('chosen',i===pick);
      door.classList.toggle('empty',i===open);
      door.disabled=pick!==null;
    });
    get('stay').disabled=get('switch').disabled=pick===null || done;
    get('newRound').disabled=!done;
    get('simulate').disabled=pick!==null && !done;
  }
  function start() {
    prize=randomDoor();pick=open=null;
    set('prompt','Choose a door. The host will open an empty one.');
    display();
  }
  function choose(i) {
    pick=i;
    open=openDoor(prize,pick);
    display();
    set('prompt','Door '+(open+1)+' is empty. Stay with '+(pick+1)+' or switch to '+(4-open-pick)+'?');
  }
  function finish(change) {
    const switched = 3-open-pick;
    if (switched===prize) wins++;
    rounds++;
    set('prompt',((change?switched:pick)===prize?'You won! ':'You missed. ')+'The prize was behind door '+(prize+1)+'. '+(pick===prize?'Staying':'Switching')+' wins this round.');
    display(true);
    score();
  }
  get('stay').onclick=()=>finish(false);
  get('switch').onclick=()=>finish(true);
  get('newRound').onclick=start;
  get('simulate').onclick=()=>{
    for(let i=0;i<1000;i++){
      const prize=randomDoor(), pick=randomDoor();
      if(3-openDoor(prize,pick)-pick===prize) wins++;
    }
    rounds+=1000;
    start();score();
  };
  get('resetGame').onclick=()=>{rounds=wins=0;start();score();};
  start();score();
}
monty();
