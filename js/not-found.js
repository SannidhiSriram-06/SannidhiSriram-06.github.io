/* GitHub Pages paths are case sensitive: send /PM and /cloud to the real pages. */
(() => {
  const p = location.pathname.replace(/\/+$/, '').toLowerCase();
  const to = p === '/pm' ? '/pm/' : p === '/cloud' ? '/' : null;
  if (to) location.replace(to + location.search + location.hash);
})();
