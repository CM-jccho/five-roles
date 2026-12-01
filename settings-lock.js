(function () {
  function lock() {
    var u = document.getElementById('sb-url');
    var k = document.getElementById('sb-key');
    if (u && !u.disabled) u.disabled = true;
    if (k) {
      if (k.type !== 'password') k.type = 'password';
      if (!k.disabled) k.disabled = true;
    }
    if (u || k) {
      var row = (u || k).closest('form') && (u || k).closest('form').querySelector('.connect-row');
      if (row && row.style.display !== 'none') row.style.display = 'none';
    }
  }
  new MutationObserver(lock).observe(document.documentElement, { childList: true, subtree: true });
  lock(); setInterval(lock, 400);
})();
