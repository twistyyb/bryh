// Links between the three layouts, so they can be compared.
(() => {
  const root = document.currentScript.getAttribute('src').replace('switch.js', '');
  const here = location.pathname.match(/\/(slots|fan)\//)?.[1] || '';
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Layout');
  nav.style.cssText = 'display:flex;gap:10px;align-items:center;font-size:13px;margin-left:auto';
  nav.innerHTML = '<span style="opacity:.6">Layout</span>' + [['', 'Spotlight'], ['slots', 'Slots'], ['fan', 'Fan']]
    .map(([dir, name]) => `<a href="${root + (dir ? dir + '/' : '') || './'}index.html" style="color:inherit;opacity:${dir === here ? 1 : .65}"${dir === here ? ' aria-current="page"' : ''}>${name}</a>`).join('');
  const view = document.querySelector('#view');
  if (view) { view.parentElement.style.flexWrap = 'wrap'; view.before(nav); }
  else document.body.prepend(nav);
})();
