(function () {
  var d = document.documentElement;
  var anim = d.classList.contains("anim");
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function whenReady(cb) {
    if (d.classList.contains("ready")) { cb(); return; }
    var mo = new MutationObserver(function () { if (d.classList.contains("ready")) { mo.disconnect(); cb(); } });
    mo.observe(d, { attributes: true, attributeFilter: ["class"] });
  }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  /* counts the first number found in a node's text up to its own value, keeping prefix and suffix */
  function countTo(node, ms, pad) {
    var m = node.textContent.match(/^(\D*)(\d+)(.*)$/);
    if (!m) return;
    var pre = m[1], end = +m[2], post = m[3], t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / ms), v = String(Math.round(end * ease(p)));
      node.textContent = pre + (pad ? ("0" + v).slice(-pad) : v) + post;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* nav: sliding indicator under the active section (stays under reduced motion, without the slide) */
  var list = $("#navlist");
  if (list) {
    var ind = document.createElement("span");
    ind.className = "nav__ind"; ind.setAttribute("aria-hidden", "true"); list.appendChild(ind);
    var links = $$("a", list);
    var secs = links.map(function (a) { var h = a.getAttribute("href"); return /^#/.test(h) ? $(h) : null; });
    var cur = -2;
    var place = function (i) {
      if (i === cur) return; cur = i;
      if (i < 0 || !links[i]) { ind.style.opacity = 0; return; }
      var lr = list.getBoundingClientRect(), r = links[i].getBoundingClientRect();
      ind.style.opacity = 1;
      ind.style.transform = "translateX(" + (r.left - lr.left + 12) + "px) scaleX(" + ((r.width - 24) / 100) + ")";
    };
    var update = function () {
      var y = innerHeight * 0.4, best = -1;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= y) best = i; });
      place(best);
    };
    var tick = false;
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; update(); }); } }, { passive: true });
    addEventListener("resize", function () { cur = -2; update(); });
    update();
  }

  if (!anim) return;

  /* loader */
  var loader = $("#loader");
  if (d.classList.contains("intro") && loader) {
    try { sessionStorage.setItem("av-intro", "1"); } catch (e) {}
    var n = $("#loader-n"), t0 = performance.now(), DUR = 1500, decoded = false, counted = false, out = false;
    var img = $(".hero__photo img");
    var dec = img && img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    Promise.race([dec, new Promise(function (r) { setTimeout(r, 3000); })]).then(function () { decoded = true; check(); });
    var finish = function () {
      if (out) return; out = true; counted = true; n.textContent = "100";
      loader.classList.add("out");
      setTimeout(function () { d.classList.add("ready"); }, 260);
      setTimeout(function () { d.classList.remove("intro"); loader.hidden = true; }, 1000);
    };
    var check = function () { if (counted && decoded && !out) finish(); };
    (function step(t) {
      if (out) return;
      var p = Math.min(1, (t - t0) / DUR);
      var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      n.textContent = ("00" + Math.round(e * 100)).slice(-3);
      if (p < 1) requestAnimationFrame(step); else { counted = true; n.textContent = "100"; check(); }
    })(t0);
    loader.addEventListener("click", finish);
    addEventListener("keydown", function () { if (d.classList.contains("intro")) finish(); });
    addEventListener("wheel", function () { if (d.classList.contains("intro")) finish(); }, { passive: true });
  } else {
    requestAnimationFrame(function () { d.classList.add("ready"); });
    if (loader) loader.hidden = true;
  }

  /* hero: stat counters, parallax, tilt */
  whenReady(function () {
    $$(".stats b").forEach(function (b, i) { setTimeout(function () { countTo(b, 1100); }, 500 + i * 120); });
  });
  var photo = $(".hero__photo"), giant = $(".giant"), hero = $(".hero");
  if (photo && giant && hero) {
    var tx = 0, ty = 0, cx = 0, cy = 0, sy = 0, raf = 0;
    var fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
    var frame = function () {
      raf = 0;
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      photo.style.translate = (cx * 10).toFixed(2) + "px " + (cy * 6 + sy * .06).toFixed(2) + "px";
      giant.style.translate = (cx * -16).toFixed(2) + "px " + (cy * -8 - sy * .12).toFixed(2) + "px";
      if (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) raf = requestAnimationFrame(frame);
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener("scroll", function () { if (scrollY < innerHeight * 1.2) { sy = scrollY; kick(); } }, { passive: true });
    if (fine) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; kick();
      });
      hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
    }
  }

  /* scroll reveals */
  var fl = $(".foot__ask");
  if (fl && window.splitChars) window.splitChars(fl);
  var targets = $$(".head h2").concat($$(".head .label"), $$(".head .sub"), fl ? [fl] : [], $$(".carousel .card, .chat.card"));
  $$("#project-list .project").forEach(function (r, i) { r.style.setProperty("--d", (i % 8) * 70 + "ms"); targets.push(r); });
  targets.forEach(function (t) { t.classList.add("rv"); });
  var secObs = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("sec-in"); secObs.unobserve(e.target); } });
  }, { threshold: .12 });
  $$(".sec").forEach(function (s) { secObs.observe(s); });
  var groups = new Map();
  var reveal = function (t) {
    t.classList.add("rv-in");
    var num = $(".project__n", t);
    if (num) {
      var delay = 120 + (parseInt(t.style.getPropertyValue("--d"), 10) || 0), txt = num.textContent;
      num.textContent = "00";
      setTimeout(function () { num.textContent = txt; countTo(num, 450, 2); }, delay);
    }
  };
  var obs = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      (groups.get(e.target) || [e.target]).forEach(reveal);
    });
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  targets.forEach(function (t) {
    /* a clipped heading never intersects, so its header triggers it */
    var o = t.tagName === "H2" ? t.parentNode : t;
    groups.set(o, (groups.get(o) || []).concat(t));
    obs.observe(o);
  });

  /* magnetic email */
  var mail = $(".mail");
  if (mail && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    mail.addEventListener("pointermove", function (e) {
      var r = mail.getBoundingClientRect();
      mail.style.translate = ((e.clientX - (r.left + r.width / 2)) * .12).toFixed(1) + "px " + ((e.clientY - (r.top + r.height / 2)) * .25).toFixed(1) + "px";
    });
    mail.addEventListener("pointerleave", function () { mail.style.translate = ""; });
  }
})();
