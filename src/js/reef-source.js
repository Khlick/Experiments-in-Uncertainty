import {scenes} from './reef-model.js';
export const get=id=>document.getElementById(id);
export function chooser(load){
  const menu=get('reefScene');
  let revision=0;
  for(const [file] of scenes)menu.add(new Option(file.replaceAll('_',' · '),file));
  menu.onchange=async()=>{
    const id=++revision;
    get('reefStatus').textContent='Loading photograph…';
    get('reefControls').disabled=true;
    const inputs=document.querySelectorAll('.reef input, .reef select:not(#reefScene), #separation');
    inputs.forEach(input=>input.disabled=true);
    try {
      const pair=await Promise.all(['leftImg8bit','gtFine'].map(async suffix=>{
        const img=new Image();
        img.src='src/data/coralscapes/'+menu.value+'_'+suffix+'.png';
        await img.decode();
        return img;
      }));
      if(id!==revision)return;
      load(...pair,scenes[menu.selectedIndex][1]);
      get('reefStatus').textContent='';
      get('reefControls').disabled=false;
      inputs.forEach(input=>input.disabled=false);
    } catch(error){
      if(id===revision)get('reefStatus').textContent='Could not verify the image pair. Reload to retry.';
      console.error(error);
    }
  };
  menu.onchange();
}
