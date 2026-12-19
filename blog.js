(function () {
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function load() {
    return fetch("blog/posts.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(function (d) {
      return (d.posts || []).filter(function (p) { return p && p.slug && p.title && !p.draft; })
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    });
  }
  function note(host, big, text) {
    host.textContent = "";
    var box = el("div", "empty-state card");
    box.appendChild(el("span", "empty-state__x", "×"));
    var t = el("div"); t.appendChild(el("p", "empty-state__big", big)); if (text) t.appendChild(el("p", "empty-state__sub", text));
    box.appendChild(t); host.appendChild(box);
  }
  function safeImg(src) { return typeof src === "string" && /^(?!\w+:|\/\/)[^\s"'<>]+$/.test(src) ? src : null; }
  /* inline formatting: escape everything, then re-open `code`, **bold**, *italic*, [text](https://...) — same rules as scripts/build-posts.mjs */
  function inline(text) {
    var frag = document.createDocumentFragment();
    var rest = String(text);
    var re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https:\/\/[^)\s"<>]+)\)/;
    while (rest.length) {
      var m = rest.match(re);
      if (!m) { frag.appendChild(document.createTextNode(rest)); break; }
      if (m.index > 0) frag.appendChild(document.createTextNode(rest.slice(0, m.index)));
      if (m[1] !== undefined) frag.appendChild(el("code", "", m[1]));
      else if (m[2] !== undefined) frag.appendChild(el("strong", "", m[2]));
      else if (m[3] !== undefined) frag.appendChild(el("em", "", m[3]));
      else { var a = el("a", "", m[4]); a.href = m[5]; a.rel = "noopener"; a.target = "_blank"; frag.appendChild(a); }
      rest = rest.slice(m.index + m[0].length);
    }
    return frag;
  }

  /* list on the home page */
  var list = document.getElementById("post-list");
  if (list) {
    var host = document.getElementById("post-host");
    load().then(function (posts) {
      if (!posts.length) { note(host, "No posts yet. Soon."); return; }
      posts.forEach(function (p, i) {
        var li = el("li", "project post");
        var meta = el("div", "project__meta");
        meta.appendChild(el("span", "project__n", String(i + 1).padStart(2, "0")));
        meta.appendChild(el("span", "project__where", p.date || ""));
        li.appendChild(meta);
        var h = el("h3"), a = el("a", "post__link", p.title); a.href = "/blog/" + encodeURIComponent(p.slug) + "/"; h.appendChild(a); li.appendChild(h);
        li.appendChild(el("p", "", p.summary || ""));
        var tags = el("ul", "tags"); tags.setAttribute("aria-label", "Tags");
        (p.tags || []).forEach(function (t) { tags.appendChild(el("li", "", t)); });
        li.appendChild(tags);
        var ar = el("span", "project__go", "→"); ar.setAttribute("aria-hidden", "true"); li.appendChild(ar);
        list.appendChild(li);
      });
      list.hidden = false; host.hidden = true;
    }).catch(function () {
      note(host, "Posts can't load here.", "Serve the folder with a static server (python3 -m http.server) instead of opening the file directly.");
    });
  }

  /* single post */
  var art = document.getElementById("post");
  if (art && !art.dataset.static) {
    var slug = new URLSearchParams(location.search).get("slug");
    function notFound() {
      art.textContent = "";
      var box = el("div", "empty-state card"); box.appendChild(el("span", "empty-state__x", "×"));
      var t = el("div"); t.appendChild(el("p", "empty-state__big", "Post not found."));
      t.appendChild(el("p", "empty-state__sub", "It may have moved or never existed. Try the list of posts."));
      box.appendChild(t); art.appendChild(box); document.title = "Post not found — Alexandre Vieira";
    }
    load().then(function (posts) {
      var p = posts.filter(function (x) { return x.slug === slug; })[0];
      if (!p) { notFound(); return; }
      document.title = p.title + " — Alexandre Vieira";
      art.textContent = "";
      var head = el("header", "head");
      head.appendChild(el("p", "label", (p.date || "") + (p.author ? " · " + p.author : "")));
      head.appendChild(el("h1", "post__title", p.title));
      if (p.tags && p.tags.length) { var tg = el("ul", "tags tags--left"); p.tags.forEach(function (t) { tg.appendChild(el("li", "", t)); }); head.appendChild(tg); }
      art.appendChild(head);
      var cover = safeImg(p.cover);
      if (cover) { var im = el("img", "post__cover"); im.src = cover; im.alt = ""; art.appendChild(im); }
      var body = el("div", "prose");
      (p.body || []).forEach(function (b) {
        b = String(b);
        var mi = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)(?:\s*\|\s*(.*))?$/);
        if (mi && safeImg(mi[2])) { var fg = el("figure", "prose__fig"), fi = el("img"); fi.src = mi[2].replace(/^\/*/, "/"); fi.alt = mi[1]; fi.loading = "lazy"; fg.appendChild(fi); if (mi[3]) fg.appendChild(el("figcaption", "", mi[3])); body.appendChild(fg); }
        else if (b.indexOf("```") === 0) { var pre = el("pre"), code = el("code", "", b.replace(/^```[^\n]*\n?/, "").replace(/\n?```\s*$/, "")); pre.appendChild(code); pre.tabIndex = 0; body.appendChild(pre); }
        else if (b.indexOf("## ") === 0) { var h2 = el("h2"); h2.appendChild(document.createTextNode(b.slice(3))); body.appendChild(h2); }
        else if (b.indexOf("> ") === 0) { var bq = el("blockquote"); bq.appendChild(inline(b.slice(2))); body.appendChild(bq); }
        else { var pEl = el("p"); pEl.appendChild(inline(b)); body.appendChild(pEl); }
      });
      art.appendChild(body);
    }).catch(function () {
      art.textContent = ""; note(art, "Post can't load here.", "Serve the folder with a static server (python3 -m http.server) instead of opening the file directly.");
    });
  }
})();
