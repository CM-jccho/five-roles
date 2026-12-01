(function () {
  try {
    var K = 'five-roles.v1', B = 'five-roles.backup', D = 'five-roles.migrated';
    var U = 'https://undotedzdwhfwebdrgyu.supabase.co';
    var A = 'sb_publishable_V73Cu64X9Zx62kgyJo31UQ_E4dhm3Qk';
    if (localStorage.getItem(D)) return;
    var raw = localStorage.getItem(B);
    if (!raw) {
      raw = localStorage.getItem(K);
      if (!raw) return;
      var cur = JSON.parse(raw);
      if (!cur || cur.version !== 1 || !cur.settings || cur.settings.connected) return;
      localStorage.setItem(B, raw);
      cur.settings.supabaseUrl = U;
      cur.settings.supabaseKey = A;
      cur.settings.connected = true;
      localStorage.setItem(K, JSON.stringify(cur));
    }
    var s = JSON.parse(raw);
    var isUuid = function (v) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v); };
    var fnv = function (str, seed) {
      var h = seed >>> 0;
      for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      return ('00000000' + h.toString(16)).slice(-8);
    };
    var uid = function (v) {
      if (v == null) return null;
      if (isUuid(v)) return v;
      var a = fnv(v, 2166136261), b = fnv(v, 305419896), c = fnv(v, 2654435761), d = fnv(v, 97531);
      return a + '-' + b.slice(0, 4) + '-4' + b.slice(5) + '-8' + c.slice(1, 4) + '-' + c.slice(4) + d;
    };
    var posts = (s.posts || []).map(function (p) {
      return { id: uid(p.id), author_seed: p.authorSeed, role: p.role, title: String(p.title).slice(0, 90),
        body: String(p.body).slice(0, 900), tags: p.tags || [], upvotes: p.upvotes || 0, created_at: p.createdAt };
    });
    var ids = {};
    posts.forEach(function (p) { ids[p.id] = 1; });
    var comments = (s.comments || []).map(function (c) {
      return { id: uid(c.id), post_id: uid(c.postId), parent_id: uid(c.parentId), author_seed: c.authorSeed,
        role: c.role, body: String(c.body).slice(0, 500), likes: c.likes || 0, created_at: c.createdAt };
    }).filter(function (c) { return ids[c.post_id]; });
    var H = { apikey: A, 'Content-Type': 'application/json' };
    fetch(U + '/auth/v1/signup', { method: 'POST', headers: H, body: '{}' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.access_token || !j.user) throw new Error('auth');
        var me = j.user.id;
        var h = { apikey: A, Authorization: 'Bearer ' + j.access_token, 'Content-Type': 'application/json',
          Prefer: 'resolution=ignore-duplicates,return=minimal' };
        posts.forEach(function (p) { p.author_id = me; });
        comments.forEach(function (c) { c.author_id = me; });
        var send = function (table, rows) {
          if (!rows.length) return Promise.resolve();
          return fetch(U + '/rest/v1/' + table + '?on_conflict=id', { method: 'POST', headers: h, body: JSON.stringify(rows) })
            .then(function (r) { if (!r.ok) throw new Error(table + ' ' + r.status); });
        };
        return send('posts', posts).then(function () { return send('comments', comments); });
      })
      .then(function () { localStorage.setItem(D, '1'); })
      .catch(function (e) { console.warn('five-roles migrate', e); });
  } catch (e) { console.warn('five-roles migrate', e); }
})();
