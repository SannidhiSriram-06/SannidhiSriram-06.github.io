/* GitHub Pages paths are case sensitive: send /pm and /Cloud to the real pages. */
(() => {
  const p = location.pathname.replace(/\/+$/, '').toLowerCase();
  if (p === '/pm') location.replace('/PM/' + location.search + location.hash);
  else if (p === '/cloud') location.replace('/cloud/' + location.search + location.hash);
})();
