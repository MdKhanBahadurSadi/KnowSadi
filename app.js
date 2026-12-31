/* KNOW SADI — shared behaviour. Plain JS, no dependencies. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector(".burger");
  if (burger) {
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("menu-open"); });
    });
  }

  /* ---------- active nav link (by filename) ---------- */
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    if ((a.getAttribute("href") || "").toLowerCase() === page) {
      a.classList.add("active");
      a.setAttribute("aria-current", "page");
    }
  });

  /* ---------- nav shadow + scroll progress ---------- */
  var nav = document.querySelector(".nav");
  var bar = document.querySelector(".progress");
  function onScroll() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 24);
    if (bar) {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    }
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- animated counters ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    if (reduced) { el.textContent = target; return; }
    var start = null, dur = 1500;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else { counters.forEach(countUp); }

  /* ---------- typing role rotator ---------- */
  var roleEl = document.querySelector("[data-roles]");
  if (roleEl) {
    var roles = roleEl.getAttribute("data-roles").split("|");
    if (reduced || roles.length < 2) {
      roleEl.textContent = roles[0];
    } else {
      var ri = 0, ci = roles[0].length, deleting = true;
      roleEl.textContent = roles[0];
      (function tick() {
        var word = roles[ri];
        ci += deleting ? -1 : 1;
        roleEl.textContent = word.slice(0, ci);
        var wait = deleting ? 34 : 68;
        if (!deleting && ci === word.length) { deleting = true; wait = 1900; }
        else if (deleting && ci === 0) { deleting = false; ri = (ri + 1) % roles.length; wait = 320; }
        setTimeout(tick, wait);
      })();
    }
  }

  /* ---------- cursor glow (lerped) ---------- */
  var glow = document.querySelector(".cursor-glow");
  if (glow && finePointer && !reduced) {
    var gx = innerWidth / 2, gy = innerHeight / 3, tx = gx, ty = gy;
    addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      gx += (tx - gx) * 0.07; gy += (ty - gy) * 0.07;
      glow.style.left = gx + "px"; glow.style.top = gy + "px";
      requestAnimationFrame(loop);
    })();
  } else if (glow) { glow.remove(); }

  /* ---------- magnetic buttons + 3D tilt cards ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.18 + "px," +
          (e.clientY - r.top - r.height / 2) * 0.28 + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
        el.style.transform = "perspective(900px) rotateX(" + (0.5 - py) * 7 + "deg) rotateY(" +
          (px - 0.5) * 9 + "deg) translateY(-4px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- particle constellation ---------- */
  var canvas = document.getElementById("particles");
  if (canvas && !reduced) {
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, pts = [], raf = null;
    function resize() {
      var dpr = Math.min(devicePixelRatio || 1, 1.6);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(64, Math.floor(W * H / 26000));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.32, vy: (Math.random() - 0.5) * 0.32,
          r: Math.random() * 1.7 + 0.5,
          gold: Math.random() < 0.22
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? "rgba(245,200,107,.75)" : "rgba(61,255,176,.65)";
        ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < 130 * 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = "rgba(120,255,195," + (0.13 * (1 - Math.sqrt(d2) / 130)) + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }
    resize(); draw();
    var rT;
    addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(resize, 180); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
      else if (!raf) draw();
    });
  }

  /* ---------- smooth page transitions ---------- */
  if (!reduced) {
    document.querySelectorAll('a[href$=".html"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
        var href = a.getAttribute("href");
        if (!href || href === page) return;
        e.preventDefault();
        document.body.classList.add("leaving");
        setTimeout(function () { location.href = href; }, 430);
      });
    });
  }
  addEventListener("pageshow", function () { document.body.classList.remove("leaving"); });

  /* ---------- project filter chips ---------- */
  var chips = document.querySelectorAll("[data-filter]");
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("on"); });
        chip.classList.add("on");
        var f = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-cat]").forEach(function (card) {
          var show = f === "all" || (card.getAttribute("data-cat") || "").split(" ").indexOf(f) !== -1;
          card.classList.toggle("hide", !show);
          if (show) { card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop"); }
        });
      });
    });
  }

  /* ---------- copy-to-clipboard buttons ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      function done() {
        var old = btn.textContent;
        btn.textContent = "Copied ✓";
        setTimeout(function () { btn.textContent = old; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else { done(); }
    });
  });

  /* ---------- splash: fast auto-advance + skip ---------- */
  if (document.body.hasAttribute("data-splash")) {
    var go = function () { location.replace("verification.html"); };
    var timer = setTimeout(go, reduced ? 600 : 2500);
    var enter = document.getElementById("enterBtn");
    if (enter) enter.addEventListener("click", function (e) {
      e.preventDefault(); clearTimeout(timer); go();
    });
    addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { clearTimeout(timer); go(); }
    });
  }

  /* ---------- verification flow ---------- */
  var yes = document.getElementById("yesButton");
  var no = document.getElementById("noButton");
  if (yes && no) {
    var ok = document.getElementById("successOverlay");
    var bad = document.getElementById("errorOverlay");
    yes.addEventListener("click", function () {
      bad.classList.remove("show");
      ok.classList.add("show");
      setTimeout(function () { location.href = "home.html"; }, reduced ? 250 : 1100);
    });
    no.addEventListener("click", function () {
      ok.classList.remove("show");
      bad.classList.add("show");
    });
    var retry = document.getElementById("retryButton");
    if (retry) retry.addEventListener("click", function () { bad.classList.remove("show"); });
  }

  /* ---------- footer year ---------- */
  var yr = document.getElementById("year");
  if (yr) yr.textContent = Math.max(2026, new Date().getFullYear());
})();
