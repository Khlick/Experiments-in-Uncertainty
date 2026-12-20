// Install after each lesson's modules have created and bound their controls.
export function inferenceFooter(lab) {
  const groups=lab.querySelectorAll('.alphaControl,.confidence,[data-inference]');
  if(!groups.length || lab.querySelector('.inferenceFooter')) return;
  const footer=document.createElement('details');
  footer.className='inferenceFooter';
  footer.innerHTML='<summary>Inference settings <span></span></summary><div></div>';
  const summary=footer.querySelector('span');
  footer.lastChild.append(...groups);
  lab.append(footer);
  function update(){
    const labels=[];
    for(const group of groups){
      if(group.hidden) continue;
      const input=group.querySelector('input');
      const option=group.querySelector('option:checked');
      if(group.matches('.alphaControl')) labels.push('α = '+(input.value/100).toFixed(2));
      else if(group.matches('.confidence')) labels.push(input.value+'% '+option.text);
      else if(group.dataset.inference==='level') labels.push(group.querySelector('select').value+'% confidence');
      else {
        if(option) labels.push(option.text);
        if(input?.checked) labels.push(input.closest('label').textContent.trim().replace(/^Show /,''));
      }
    }
    summary.textContent=labels.join('  ·  ');
    footer.hidden=!labels.length;
  }
  footer.addEventListener('input',update);
  footer.addEventListener('change',update);
  const observer=new MutationObserver(update);
  for(const group of groups) observer.observe(group,{attributes:true,attributeFilter:['hidden']});
  update();
}
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.lab').forEach(inferenceFooter);
});
