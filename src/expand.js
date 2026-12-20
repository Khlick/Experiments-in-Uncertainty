export function bindExpand(button) {
  const panel = button.closest('.instrument, .lab');
  button.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await panel.requestFullscreen();
    else panel.classList.toggle('expanded');
    sync();
  };
  function sync() {
    const active = document.fullscreenElement === panel || panel.classList.contains('expanded');
    button.textContent = active ? '×' : '⛶';
    button.title = active ? 'Exit full screen' : 'Full screen';
    button.setAttribute('aria-label',button.title);
  }
  document.addEventListener('fullscreenchange',sync);
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape') {
      panel.classList.remove('expanded');
      sync();
    }
  });
  sync();
}


document.querySelectorAll('.expand').forEach(bindExpand);
