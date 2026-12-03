(function () {
  function splitChars(el) {
    var label = el.textContent, c = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            /* a hyphenated word may break after its hyphen ("Techno-" / "democracy") */
            part.split(/(?<=-)(?=.)/).forEach(function (piece, k) {
              if (k) frag.appendChild(document.createElement("wbr"));
              var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
              piece.split("").forEach(function (ch) { var s = document.createElement("span"); s.className = "ch"; s.style.setProperty("--c", c++); s.textContent = ch; w.appendChild(s); });
              frag.appendChild(w);
            });
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    }
    walk(el);
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = label; el.insertBefore(sr, el.firstChild);
    return c;
  }
  window.splitChars = splitChars;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* Projects */
  var list = document.getElementById("project-list");
  (window.PROJECTS || []).forEach(function (p) {
    var li = el("li", "project");
    var meta = el("div", "project__meta");
    meta.appendChild(el("span", "project__n", String(list.children.length + 1).padStart(2, "0")));
    if (p.where) {
      var where = el("span", "project__where");
      p.where.split(" · ").forEach(function (part) { where.appendChild(el("span", "", part)); });
      meta.appendChild(where);
    }
    li.appendChild(meta);
    li.appendChild(el("h3", "", p.name));
    li.appendChild(el("p", "", p.line));
    var tags = el("ul", "tags"); tags.setAttribute("aria-label", "Tags");
    (p.tags || []).forEach(function (t) { tags.appendChild(el("li", "", t)); });
    li.appendChild(tags);
    var ar = el("span", "project__go", "→"); ar.setAttribute("aria-hidden", "true"); li.appendChild(ar);
    list.appendChild(li);
  });

  /* Ideal carousel */
  var ideals = window.IDEALS || [], track = document.getElementById("track"),
      count = document.getElementById("count"), car = document.getElementById("carousel"), idx = 0;
  ideals.forEach(function (d, i) {
    var s = el("div", "slide"); s.setAttribute("role", "group"); s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", (i + 1) + " of " + ideals.length + ": " + d.word);
    s.appendChild(el("span", "slide__n", String(i + 1).padStart(2, "0") + " / " + String(ideals.length).padStart(2, "0")));
    var wd = el("p", "slide__w", d.word); splitChars(wd); s.appendChild(wd);
    s.appendChild(el("p", "slide__t", d.text));
    track.appendChild(s);
  });
  var slides = Array.prototype.slice.call(track.children);
  /* shrink an ideal's word when its longest word is wider than the card (narrow phones) */
  function fitWords() {
    slides.forEach(function (s) {
      var wd = s.querySelector(".slide__w"); wd.style.fontSize = "";
      var room = wd.clientWidth, widest = 0;
      Array.prototype.forEach.call(wd.querySelectorAll(".w"), function (w) { widest = Math.max(widest, w.getBoundingClientRect().width); });
      if (room && widest > room) wd.style.fontSize = (parseFloat(getComputedStyle(wd).fontSize) * room / widest * 0.98).toFixed(1) + "px";
    });
  }
  fitWords();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  var fitT; addEventListener("resize", function () { clearTimeout(fitT); fitT = setTimeout(fitWords, 100); });
  function go(n, instant) {
    idx = (n + ideals.length) % ideals.length;
    track.style.transitionDuration = (instant || reduce.matches) ? "0s" : "";
    track.style.transform = "translateX(" + (-100 * idx) + "%)";
    slides.forEach(function (s, i) { if (i === idx) { s.removeAttribute("aria-hidden"); s.removeAttribute("inert"); s.classList.remove("is-active"); void s.offsetWidth; s.classList.add("is-active"); } else { s.setAttribute("aria-hidden", "true"); s.setAttribute("inert", ""); s.classList.remove("is-active"); } });
    count.textContent = ideals[idx].word + " (" + (idx + 1) + " of " + ideals.length + ")";
    count.classList.remove("flip"); void count.offsetWidth; count.classList.add("flip");
  }
  document.getElementById("prev").addEventListener("click", function () { go(idx - 1); });
  document.getElementById("next").addEventListener("click", function () { go(idx + 1); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var t = e.target.tagName; if (t === "INPUT" || t === "TEXTAREA") return;
    var r = car.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    go(idx + (e.key === "ArrowRight" ? 1 : -1));
  });
  var sx = null, sy = null;
  track.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  track.addEventListener("touchend", function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
  go(0, true);

  /* About: Q&A */
  var about = window.ABOUT || { items: [], fallback: "" },
      log = document.getElementById("log"), chips = document.getElementById("chips"),
      form = document.getElementById("ask"), input = document.getElementById("q"),
      announce = document.getElementById("announce"), timer = null;
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " "); }
  function match(q) {
    var words = norm(q).split(/\s+/).filter(Boolean), best = null, top = 0;
    about.items.forEach(function (it) {
      var keys = it.keys.map(norm), score = 0;
      if (norm(it.q).trim() === words.join(" ")) score += 10;
      words.forEach(function (w) { if (keys.indexOf(w) > -1) score += 2; else if (w.length > 3 && keys.some(function (k) { return k.indexOf(w) === 0 || w.indexOf(k) === 0 && k.length > 3; })) score += 1; });
      if (score > top) { top = score; best = it; }
    });
    return top >= 2 ? best.a : null;
  }
  function empty() { if (!log.children.length) log.appendChild(el("p", "empty", "Nothing asked yet.")); }
  function ask(q) {
    q = q.trim(); if (!q) return;
    clearTimeout(timer);
    var e = log.querySelector(".empty"); if (e) e.remove();
    log.appendChild(el("div", "msg msg--q", q));
    var a = el("div", "msg msg--a"), who = el("span", "who", "alexandre"), body = el("span", "body");
    a.appendChild(who); a.appendChild(body); log.appendChild(a);
    var found = match(q), text = found || about.fallback;
    announce.textContent = "";
    function done() { a.classList.remove("typing"); if (!found) { var l = el("a", "contact-link", " Go to contact"); l.href = "#contact"; body.appendChild(l); } announce.textContent = text; log.scrollTop = log.scrollHeight; }
    if (reduce.matches) { body.textContent = text; done(); return; }
    a.classList.add("typing"); var i = 0;
    (function tick() {
      i += 1; body.textContent = text.slice(0, i); log.scrollTop = log.scrollHeight;
      if (i < text.length) timer = setTimeout(tick, 16 + Math.random() * 22); else done();
    })();
  }
  about.items.forEach(function (it) {
    if (it.chip === false) return;
    var li = el("li"), b = el("button", "", it.q); b.type = "button";
    b.addEventListener("click", function () { ask(it.q); });
    li.appendChild(b); chips.appendChild(li);
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); input.value = ""; });
  empty();
})();
