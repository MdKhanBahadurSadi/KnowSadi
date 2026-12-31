/* KNOW SADI — shared behaviour. Plain JS, no dependencies.
   Round 2: one pointer rAF loop (glow + hero parallax), char/word
   mask reveals, pointer-reactive particles, sliding nav indicator,
   timeline draw, FLIP-ish filter. Transform/opacity only. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var lerp = function (a, b, t) { return a + (b - a) * t; };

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

  /* ---------- active nav link + sliding indicator ---------- */
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  var navLinks = document.querySelector(".nav-links");
  var activeLink = null;
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    if ((a.getAttribute("href") || "").toLowerCase() === page) {
      a.classList.add("active");
      a.setAttribute("aria-current", "page");
      activeLink = a;
    }
  });
  if (navLinks && finePointer && !reduced && innerWidth > 920) {
    var ind = document.createElement("span");
    ind.className = "nav-ind";
    ind.setAttribute("aria-hidden", "true");
    navLinks.appendChild(ind);
    var moveInd = function (a) {
      if (!a) { ind.style.opacity = "0"; return; }
      ind.style.width = a.offsetWidth + "px";
      ind.style.transform = "translate(" + a.offsetLeft + "px,-50%)";
      ind.style.opacity = "1";
    };
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("pointerenter", function () { moveInd(a); });
      a.addEventListener("focus", function () { moveInd(a); });
    });
    navLinks.addEventListener("pointerleave", function () { moveInd(activeLink); });
    addEventListener("resize", function () { moveInd(activeLink); });
    /* settle after fonts/layout */
    setTimeout(function () { moveInd(activeLink); }, 350);
  }

  /* ---------- text splitting: hero chars, section-title words ---------- */
  function splitChars(el) {
    var label = el.textContent.replace(/\s+/g, " ").trim();
    el.setAttribute("aria-label", label);
    var ci = 0;
    el.querySelectorAll(".line > span").forEach(function (line) {
      var text = line.textContent;
      line.textContent = "";
      line.setAttribute("aria-hidden", "true");
      text.split("").forEach(function (ch) {
        var s = document.createElement("span");
        s.className = "char";
        s.style.setProperty("--ci", ci++);
        s.textContent = ch === " " ? "\u00A0" : ch;
        line.appendChild(s);
      });
    });
  }
  function splitWords(el) {
    var wi = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var mask = document.createElement("span");
            mask.className = "w-mask";
            var w = document.createElement("span");
            w.className = "w";
            w.style.setProperty("--wi", wi++);
            w.textContent = part;
            mask.appendChild(w);
            frag.appendChild(mask);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    })(el);
  }
  var heroTitle = document.querySelector(".hero h1");
  if (heroTitle && !reduced) splitChars(heroTitle);
  if (!reduced) {
    document.querySelectorAll(".sec-title, .page-hero h1").forEach(function (el) {
      var wasIn = el.classList.contains("in");
      splitWords(el);
      if (wasIn) {
        /* re-trigger so above-the-fold titles still animate their words */
        el.classList.remove("in");
        void el.offsetWidth;
        requestAnimationFrame(function () { el.classList.add("in"); });
      }
    });
  }
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.classList.add("ready"); });
  });

  /* ---------- nav shadow, scroll progress, timeline draw ---------- */
  var nav = document.querySelector(".nav");
  var bar = document.querySelector(".progress");
  var timeline = document.querySelector(".timeline");
  var scrollTicking = false;
  function onScrollFrame() {
    scrollTicking = false;
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 24);
    if (bar) {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
    }
    if (timeline && !reduced) {
      var r = timeline.getBoundingClientRect();
      var p = (innerHeight * 0.78 - r.top) / Math.max(r.height, 1);
      timeline.style.setProperty("--tl", Math.max(0, Math.min(p, 1)).toFixed(3));
    }
  }
  addEventListener("scroll", function () {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScrollFrame); }
  }, { passive: true });
  onScrollFrame();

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

  /* ---------- animated counters (expo-out) ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    if (reduced) { el.textContent = target; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)));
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
      var ri = 0, ci2 = roles[0].length, deleting = true;
      roleEl.textContent = roles[0];
      (function tick() {
        var word = roles[ri];
        ci2 += deleting ? -1 : 1;
        roleEl.textContent = word.slice(0, ci2);
        var wait = deleting ? 34 : 68;
        if (!deleting && ci2 === word.length) { deleting = true; wait = 1900; }
        else if (deleting && ci2 === 0) { deleting = false; ri = (ri + 1) % roles.length; wait = 320; }
        setTimeout(tick, wait);
      })();
    }
  }

  /* ---------- terminal typing (real facts, typed on view) ---------- */
  var term = document.querySelector("[data-terminal]");
  if (term) {
    var lines = Array.prototype.slice.call(term.querySelectorAll(".tline"));
    if (reduced || !("IntersectionObserver" in window)) {
      lines.forEach(function (l) { l.style.opacity = "1"; });
    } else {
      lines.forEach(function (l) { l.style.opacity = "0"; });
      var tio = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        tio.disconnect();
        var li = 0;
        (function nextLine() {
          if (li >= lines.length) return;
          var line = lines[li++];
          var full = line.getAttribute("data-text") || line.textContent;
          line.style.opacity = "1";
          if (line.classList.contains("out")) {
            /* output lines fade in whole (may contain <b> highlights) */
            setTimeout(nextLine, 300);
            return;
          }
          var n = 0;
          line.textContent = "";
          (function typeCh() {
            line.textContent = full.slice(0, ++n);
            if (n < full.length) setTimeout(typeCh, 42);
            else setTimeout(nextLine, 340);
          })();
        })();
      }, { threshold: 0.35 });
      tio.observe(term);
    }
  }

  /* ---------- unified pointer loop: glow + hero parallax ---------- */
  var glow = document.querySelector(".cursor-glow");
  var hero = document.querySelector(".hero");
  var pointer = { x: innerWidth / 2, y: innerHeight / 3, tx: innerWidth / 2, ty: innerHeight / 3, active: false };
  if (finePointer && !reduced && (glow || hero)) {
    addEventListener("pointermove", function (e) {
      pointer.tx = e.clientX; pointer.ty = e.clientY; pointer.active = true;
    }, { passive: true });
    var px = 0, py = 0;
    (function loop() {
      pointer.x = lerp(pointer.x, pointer.tx, 0.08);
      pointer.y = lerp(pointer.y, pointer.ty, 0.08);
      if (glow) {
        glow.style.left = pointer.x + "px";
        glow.style.top = pointer.y + "px";
      }
      if (hero && pointer.active) {
        var r = hero.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) {
          var nx = (pointer.tx / innerWidth - 0.5) * 2;
          var ny = (pointer.ty / innerHeight - 0.5) * 2;
          px = lerp(px, nx, 0.045);
          py = lerp(py, ny, 0.045);
          hero.style.setProperty("--px", px.toFixed(3));
          hero.style.setProperty("--py", py.toFixed(3));
        }
      }
      requestAnimationFrame(loop);
    })();
  } else if (glow) { glow.remove(); }

  /* ---------- magnetic buttons (spring-back) + tilt + spotlight ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.classList.remove("springing");
        el.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.18 + "px," +
          (e.clientY - r.top - r.height / 2) * 0.28 + "px)";
      });
      el.addEventListener("pointerleave", function () {
        el.classList.add("springing");
        el.style.transform = "";
      });
    });
    document.querySelectorAll("[data-tilt], .contact-card, .skill-card, .pref").forEach(function (el) {
      var tilt = el.hasAttribute("data-tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var pxn = (e.clientX - r.left) / r.width, pyn = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", pxn * 100 + "%");
        el.style.setProperty("--my", pyn * 100 + "%");
        if (tilt) {
          el.style.transform = "perspective(900px) rotateX(" + (0.5 - pyn) * 6 + "deg) rotateY(" +
            (pxn - 0.5) * 8 + "deg) translateY(-4px)";
        }
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- particle network: pointer links + gentle attraction ---------- */
  var canvas = document.getElementById("particles");
  if (canvas && !reduced) {
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, pts = [], raf = null;
    function resize() {
      var dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var density = finePointer ? 26000 : 42000; /* fewer on touch/mobile */
      var n = Math.min(64, Math.floor(W * H / density));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
          r: Math.random() * 1.7 + 0.5,
          gold: Math.random() < 0.22
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var LINK = 130, PLINK = 170;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        /* gentle attraction toward pointer, capped */
        if (finePointer && pointer.active) {
          var adx = pointer.x - p.x, ady = pointer.y - p.y;
          var ad2 = adx * adx + ady * ady;
          if (ad2 < PLINK * PLINK && ad2 > 900) {
            var ad = Math.sqrt(ad2);
            p.vx += (adx / ad) * 0.004;
            p.vy += (ady / ad) * 0.004;
          }
          /* pointer link */
          if (ad2 < PLINK * PLINK) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y); ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = "rgba(245,200,107," + (0.16 * (1 - Math.sqrt(ad2) / PLINK)) + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        /* velocity cap + drift */
        var sp = Math.hypot(p.vx, p.vy);
        if (sp > 0.55) { p.vx *= 0.55 / sp; p.vy *= 0.55 / sp; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        p.x = Math.max(0, Math.min(W, p.x));
        p.y = Math.max(0, Math.min(H, p.y));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? "rgba(245,200,107,.75)" : "rgba(61,255,176,.65)";
        ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = "rgba(120,255,195," + (0.13 * (1 - Math.sqrt(d2) / LINK)) + ")";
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

  /* ---------- project filter: fade out, reflow, stagger in ---------- */
  var chips = document.querySelectorAll("[data-filter]");
  if (chips.length) {
    var filtering = false;
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        if (filtering) return;
        chips.forEach(function (c) { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); });
        chip.classList.add("on");
        chip.setAttribute("aria-pressed", "true");
        var f = chip.getAttribute("data-filter");
        var cards = Array.prototype.slice.call(document.querySelectorAll("[data-cat]"));
        var apply = function () {
          var shown = 0;
          cards.forEach(function (card) {
            var show = f === "all" || (card.getAttribute("data-cat") || "").split(" ").indexOf(f) !== -1;
            card.classList.toggle("hide", !show);
            card.classList.remove("fading");
            if (show && !reduced) {
              card.classList.remove("pop");
              card.style.animationDelay = (shown++ * 55) + "ms";
              void card.offsetWidth;
              card.classList.add("pop");
            }
          });
          filtering = false;
        };
        if (reduced) { apply(); return; }
        filtering = true;
        cards.forEach(function (card) {
          if (!card.classList.contains("hide")) card.classList.add("fading");
        });
        setTimeout(apply, 240);
      });
    });
  }

  /* ---------- copy-to-clipboard: success morph ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      function done() {
        if (btn.classList.contains("copied")) return;
        var old = btn.textContent;
        btn.textContent = "Copied ✓";
        btn.classList.add("copied");
        setTimeout(function () {
          btn.textContent = old;
          btn.classList.remove("copied");
        }, 1800);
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
