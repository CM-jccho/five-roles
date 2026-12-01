(function () {
  var st = document.createElement('style');
  st.textContent = '#sb-key{-webkit-text-security:disc;text-security:disc}';
  document.head.appendChild(st);
  function lock() {
    var u = document.getElementById('sb-url');
    var k = document.getElementById('sb-key');
    if (u && !u.disabled) u.disabled = true;
    if (k) {
      if (k.getAttribute('type') !== 'password') k.setAttribute('type', 'password');
      if (!k.disabled) k.disabled = true;
      if (!k.__lk) {
        k.__lk = 1;
        new MutationObserver(lock).observe(k, { attributes: true, attributeFilter: ['type', 'disabled'] });
      }
    }
    if (u || k) {
      var f = (u || k).closest('form');
      var row = f && f.querySelector('.connect-row');
      if (row && row.style.display !== 'none') row.style.display = 'none';
    }
  }
  new MutationObserver(lock).observe(document.documentElement, { childList: true, subtree: true });
  lock();
})();
