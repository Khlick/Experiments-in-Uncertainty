const root = document.documentElement;
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let preference;
try { preference = localStorage.getItem('book-theme'); } catch {}
function applyTheme() {
  root.dataset.theme = preference || (systemTheme.matches ? 'dark' : 'light');
  const toggle = document.querySelector('#theme');
  if (!toggle) return;
  const dark = root.dataset.theme === 'dark';
  toggle.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
  const icon = dark
    ? '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
    : '<path fill="currentColor" d="M10 3A9 9 0 1 0 21 14 9 9 0 0 1 10 3"/>';
  toggle.innerHTML = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">' + icon + '</svg>';
}
applyTheme();
systemTheme.addEventListener('change', applyTheme);
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  document.querySelector('#theme').onclick = () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('book-theme', preference); } catch {}
    applyTheme();
  };
  const logo = document.querySelector('.brand svg');
  for (let x = 5; x <= 95; x += 5) {
    const y = 36 - 31 * Math.exp(-(((x - 50) / 20) ** 2));
    logo.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="2"/>`);
  }
});

// Apply the same navigation policy to static citations and generated links.
function configureLink(anchor) {
  const url = new URL(anchor.href,document.baseURI);
  const external = /^https?:$/.test(url.protocol) && url.origin!==location.origin;
  if (external) {
    anchor.target = '_blank';
    anchor.relList.add('noopener','noreferrer');
  } else {
    anchor.removeAttribute('target');
  }
}
function checkLinks(node) {
  if (node.nodeType!==Node.ELEMENT_NODE) return;
  if (node.matches('a[href]')) configureLink(node);
  if (node.namespaceURI==='http://www.w3.org/1999/xhtml') {
    node.querySelectorAll('a[href]').forEach(configureLink);
  }
}
new MutationObserver(records=>{
  for (const record of records) {
    if (record.type==='attributes') checkLinks(record.target);
    else record.addedNodes.forEach(checkLinks);
  }
}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
document.querySelectorAll('a[href]').forEach(configureLink);
