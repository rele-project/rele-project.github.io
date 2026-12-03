// The hero picture: dots drift and link up when they pass near each other; dots in reach of
// the logo link to it in amber; one of the four icons is lit at a time, in turn, and dots
// near it link to it too. Without this file, or with reduced motion, the still star stays.
(function () {
  "use strict";
  var art = document.getElementById("art");
  if (!art || !window.requestAnimationFrame) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var cv = art.querySelector("canvas");
  var ctx = cv && cv.getContext && cv.getContext("2d");
  if (!ctx) return;
  var badges = [].slice.call(art.querySelectorAll(".badge"));
  var SPOT = [[38, 38], [362, 38], [38, 362], [362, 362]];   // the icons, in viewBox units
  var HUB = [200, 200], LINK = 88, REACH = 100, ICON = 120, N = 34, TURN = 2.2;

  var dots = [];
  for (var i = 0; i < N; i++) {
    var a = Math.random() * Math.PI * 2, v = 7 + Math.random() * 9;
    dots.push({ x: 14 + Math.random() * 372, y: 14 + Math.random() * 372, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
  }

  var col = {};
  function colours() {
    var cs = getComputedStyle(document.documentElement);
    col.dot = cs.getPropertyValue("--muted").trim() || "#A79F92";
    col.line = cs.getPropertyValue("--edge2").trim() || "#5E584D";
    col.hot = cs.getPropertyValue("--accent").trim() || "#F2B233";
    // amber on white needs more weight: the links take a deeper amber in the light theme
    col.link = document.documentElement.getAttribute("data-theme") === "light" ? "#D08A00" : col.hot;
  }
  colours();
  new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  var scale = 1;
  function size() {
    var w = art.clientWidth, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
    scale = (w * dpr) / 400;
  }

  function line(a, b, alpha, colour, width) {
    ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }

  var lit = -1, clock = 0;
  function draw(dt) {
    clock += dt;
    var turn = Math.floor(clock / TURN) % badges.length;
    if (turn !== lit) {
      if (lit >= 0) badges[lit].classList.remove("hi");
      lit = turn; badges[lit].classList.add("hi");
    }
    var spot = SPOT[lit];

    dots.forEach(function (d) {
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.x < 8 || d.x > 392) { d.vx = -d.vx; d.x = Math.max(8, Math.min(392, d.x)); }
      if (d.y < 8 || d.y > 392) { d.vy = -d.vy; d.y = Math.max(8, Math.min(392, d.y)); }
    });

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 400, 400);
    ctx.lineCap = "round";
    var hot = [];
    for (var i = 0; i < N; i++) {
      var p = dots[i], pi = [p.x, p.y];
      for (var j = i + 1; j < N; j++) {
        var q = dots[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < LINK) line(pi, [q.x, q.y], (1 - d / LINK) * 0.85, col.line, 1.6);
      }
      var dh = Math.hypot(p.x - HUB[0], p.y - HUB[1]);
      if (dh < REACH) { line(HUB, pi, (1 - dh / REACH) * 0.8, col.link, 2); hot[i] = true; }
      var ds = Math.hypot(p.x - spot[0], p.y - spot[1]);
      if (ds < ICON) { line(spot, pi, (1 - ds / ICON) * 0.95, col.link, 2); hot[i] = true; }
    }
    for (i = 0; i < N; i++) {
      ctx.globalAlpha = 1; ctx.fillStyle = hot[i] ? col.hot : col.dot;
      ctx.beginPath(); ctx.arc(dots[i].x, dots[i].y, hot[i] ? 5 : 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  var running = false, visible = true, last = 0;
  function frame(now) {
    if (!running) return;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    draw(dt);
    requestAnimationFrame(frame);
  }
  function update() {
    var go = visible && !document.hidden;
    if (go && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!go) running = false;
  }

  size();
  cv.hidden = false;
  art.classList.add("live");
  if (window.ResizeObserver) new ResizeObserver(size).observe(art); else window.addEventListener("resize", size);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); }).observe(art);
  }
  document.addEventListener("visibilitychange", update);
  draw(0);
  update();
})();
