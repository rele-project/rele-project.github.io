// How it works, as five short scenes. The page works without this file: the figure then
// shows the static tree and the five steps as a plain list.
//
// Each scene is drawn by a pure function of its own clock (draw(step, t)), so jumping to a
// step, pausing, and reduced motion need no state beyond the step and the time. Nothing here
// writes markup with inline style or script; CSP is default-src 'self'.
(function () {
  "use strict";
  var fig = document.getElementById("how-x");
  if (!fig || !window.requestAnimationFrame || !document.createElementNS) return;
  var NS = "http://www.w3.org/2000/svg";
  var stage = fig.querySelector(".how-stage");
  var items = [].slice.call(fig.querySelectorAll(".how-steps li"));
  var ctl = fig.querySelector(".how-ctl");
  var playBtn = fig.querySelector(".how-play");
  if (!stage || items.length !== 5 || !ctl || !playBtn) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── the network ──────────────────────────────────────────────────────────
  var P = {
    Y: [60, 205], H1: [170, 125], H2: [170, 300],
    a1: [285, 62], a2: [272, 160], a3: [292, 250], a4: [276, 342],
    b1: [392, 36], b2: [408, 98], b3: [388, 150], b4: [414, 206], b5: [392, 258], b6: [412, 310], b7: [390, 360], b8: [440, 392],
    c1: [512, 28], c2: [536, 78], c3: [510, 128], c4: [540, 176], c5: [514, 222], c6: [542, 266], c7: [512, 310], c8: [546, 350], c9: [520, 396],
    d1: [612, 52], d2: [604, 136], d3: [618, 200], d4: [604, 262], d5: [616, 326], d6: [606, 392],
    N: [330, 410]
  };
  // Who passes the stream to whom; H1 is the helper the broadcaster sends to.
  var KIDS = {
    H1: ["a1", "a2", "a3", "a4"],
    a1: ["b1", "b2"], a2: ["b3", "b4"], a3: ["b5", "b6"], a4: ["b7", "b8"],
    b1: ["c1"], b2: ["c2"], b3: ["c3"], b4: ["c4", "c5"], b5: ["c6"], b6: ["c7", "c8"], b7: ["N"], b8: ["c9"],
    c1: ["d1"], c3: ["d2"], c5: ["d3"], c6: ["d4"], c8: ["d5"], c9: ["d6"]
  };
  // After a3 leaves (scene 4) its two phones take the stream from neighbours they already had.
  var KIDS4 = {};
  Object.keys(KIDS).forEach(function (k) { KIDS4[k] = KIDS[k].slice(); });
  delete KIDS4.a3;
  KIDS4.H1 = ["a1", "a2", "a4"]; KIDS4.a2 = ["b3", "b4", "b5"]; KIDS4.a4 = ["b7", "b8", "b6"];
  var EXTRA = [["a1", "a2"], ["a2", "a3"], ["a3", "a4"], ["b2", "b3"], ["b4", "b5"], ["b6", "b7"], ["c2", "c3"], ["c4", "c5"], ["c7", "c8"],
    ["d2", "d3"], ["d4", "d5"], ["a2", "b2"], ["b5", "c5"], ["c4", "d2"], ["a2", "b5"], ["a4", "b6"],
    ["H1", "H2"], ["H2", "a3"], ["H2", "a4"], ["N", "a4"], ["N", "b8"]];
  var JOIN = ["a4", "b7", "b8"];          // whom the new phone is introduced to in scene 1
  var CHAT = ["b3", "d5"];                // the two phones of scene 5
  var PHONES = Object.keys(P).filter(function (k) { return /^[abcdN]/.test(k); });

  function key(a, b) { return a < b ? a + "|" + b : b + "|" + a; }
  var edges = {};
  Object.keys(KIDS).forEach(function (p) { KIDS[p].forEach(function (c) { edges[key(p, c)] = [p, c]; }); });
  EXTRA.forEach(function (e) { edges[key(e[0], e[1])] = e; });

  function depths(kids) {
    var d = { H1: 0 }, q = ["H1"];
    while (q.length) { var n = q.shift(); (kids[n] || []).forEach(function (c) { d[c] = d[n] + 1; q.push(c); }); }
    return d;
  }
  var D1 = depths(KIDS), D4 = depths(KIDS4);
  function under(n, kids) { var out = [n]; (kids[n] || []).forEach(function (c) { out = out.concat(under(c, kids)); }); return out; }
  var LOST = under("a3", KIDS);           // a3 and the seven phones it fed

  // ── drawing ─────────────────────────────────────────────────────────────
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var svg = el("svg", { viewBox: "0 0 640 440", role: "img" });
  var gMesh = el("g", {}, svg), gOver = el("g", {}, svg), gNodes = el("g", {}, svg),
      gRings = el("g", {}, svg), gPk = el("g", {}, svg), gLb = el("g", {}, svg);

  var line = {};
  Object.keys(edges).forEach(function (k) {
    var a = P[edges[k][0]], b = P[edges[k][1]];
    line[k] = el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], "class": "hx-mesh" }, gMesh);
  });
  var leg = el("line", { x1: P.Y[0], y1: P.Y[1], x2: P.H1[0], y2: P.H1[1], "class": "hx-leg hx-fade" }, gOver);
  var joins = JOIN.map(function (n) {
    var a = P.N, b = P[n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { len: len, e: el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], "class": "hx-draw", "stroke-dasharray": len }, gOver) };
  });
  var cA = P[CHAT[0]], cB = P[CHAT[1]], cC = [560, 150];
  var dm = el("path", { d: "M" + cA + " Q" + cC + " " + cB, "class": "hx-dm hx-fade" }, gOver);

  var node = {};
  PHONES.forEach(function (n) { node[n] = el("circle", { cx: P[n][0], cy: P[n][1], r: 7, "class": "hx-ph" }, gNodes); });
  ["H1", "H2"].forEach(function (n) {
    var g = el("g", { "class": "hx-hp", transform: "translate(" + P[n] + ")" }, gNodes);
    el("rect", { x: -13, y: -13, width: 26, height: 26, rx: 6 }, g);
    el("path", { d: "M-6 -5h12M-6 0h12M-6 5h12" }, g);
    node[n] = g;
  });
  var you = el("g", { "class": "hx-you", transform: "translate(" + P.Y + ")" }, gNodes);
  el("circle", { r: 11 }, you);
  el("path", { d: "M16 -9a13 13 0 0 1 0 18M-16 -9a13 13 0 0 0 0 18" }, you);
  var xMark = el("path", { d: "M" + (P.a3[0] - 6) + " " + (P.a3[1] - 6) + "l12 12m0 -12l-12 12", "class": "hx-x hx-fade" }, gNodes);

  function label(x, y, cls, anchor) { return el("text", { x: x, y: y, "class": cls + " hx-fade", "text-anchor": anchor || "middle" }, gLb); }
  var L = {
    you: label(P.Y[0], P.Y[1] + 34, "hx-lb big"),
    h1: label(P.H1[0], P.H1[1] + 30, "hx-lb"), h2: label(P.H2[0], P.H2[1] + 30, "hx-lb"),
    nw: label(P.N[0] - 14, P.N[1] + 4, "hx-lb", "end"),
    gone: label(P.a3[0], P.a3[1] + 24, "hx-lb"),
    ca: label(cA[0] - 14, cA[1] + 4, "hx-lb big", "end"), cb: label(cB[0] - 2, cB[1] + 26, "hx-lb big"),
    hud: label(16, 26, "hx-hud", "start"), hud2: label(16, 46, "hx-hud2", "start")
  };
  L.h1.textContent = "Helper"; L.h2.textContent = "Helper"; L.nw.textContent = "New phone";
  L.gone.textContent = "Gone"; L.ca.textContent = "You"; L.cb.textContent = "A friend";

  var pool = [], ringPool = [], sealPool = [];
  function take(arr, make, i) { while (arr.length <= i) arr.push(make()); return arr[i]; }
  function mkPk() { return el("circle", { r: 4.5 }, gPk); }
  function mkRing() { return el("circle", { "class": "hx-ring" }, gRings); }
  function mkSeal() {
    var g = el("g", { "class": "hx-seal" }, gPk);
    el("rect", { x: -9, y: -8, width: 18, height: 16, rx: 4 }, g);
    el("path", { d: "M-3.5 -1v-2.5a3.5 3.5 0 0 1 7 0v2.5M-4.5 -1h9v5.5h-9z" }, g);
    return g;
  }

  // ── the five scenes, each a function of its clock ───────────────────────
  var DUR = [6.5, 5.5, 7, 8, 7];
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function at(a, b, t) { return clamp((t - a) / (b - a)); }
  function lerp(a, b, p) { return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]; }
  function quad(a, c, b, p) {
    var u = 1 - p;
    return [u * u * a[0] + 2 * u * p * c[0] + p * p * b[0], u * u * a[1] + 2 * u * p * c[1] + p * p * b[1]];
  }

  function draw(step, t) {
    var pk = [], rings = [], seals = [], on = {}, off = {}, hot = {}, lit = {}, gone = {};
    var hud = "", hud2 = "", youLabel = "You, on air", showLeg = step >= 1 && step <= 3;

    // the broadcaster's stream to its helper (scenes 2 to 4)
    function stream(from) {
      for (var s = from; s < t; s += 0.4) {
        var p = (t - s) / 0.6;
        if (p <= 1) pk.push({ at: lerp(P.Y, P.H1, p) });
      }
      for (var r = from; r < t; r += 1.3) {
        var q = (t - r) / 1.2;
        if (q <= 1) rings.push({ at: P.Y, r: 12 + 16 * q, o: 0.7 * (1 - q) });
      }
    }
    // one wave of audio down a tree, starting at the helper at time w
    function wave(kids, dep, w, light) {
      Object.keys(kids).forEach(function (p) {
        kids[p].forEach(function (c) {
          var s = w + dep[p] * 0.55, e = s + 0.55, q = (t - s) / (e - s);
          if (q >= 0 && q <= 1) pk.push({ at: lerp(P[p], P[c], q) });
          if (light && t >= e) on[c] = true;
          if (t >= s) lit[key(p, c)] = true;
        });
      });
    }

    if (step === 0) {                                 // 1 · Join
      youLabel = "You";
      var appear = at(0, 0.6, t);
      if (appear < 1) rings.push({ at: P.N, r: 8 + 14 * appear, o: 0.8 * (1 - appear) });
      var q1 = at(0.9, 1.9, t);
      if (q1 > 0 && q1 < 1) pk.push({ at: lerp(P.N, P.H2, q1), cls: "intro" });
      for (var i = 0; i < 3; i++) {
        var q2 = at(2.2 + i * 0.18, 3.2 + i * 0.18, t);
        if (q2 > 0 && q2 < 1) pk.push({ at: lerp(P.H2, P.N, q2), cls: "intro" });
      }
      var made = 0;
      joins.forEach(function (j, k) {
        var d = at(3.6 + k * 0.45, 4.2 + k * 0.45, t);
        if (d >= 1) made++;
        j.e.setAttribute("stroke-dashoffset", j.len * (1 - d));
        j.e.style.opacity = t < 5.6 ? 1 : 1 - at(5.6, 6.2, t);
        if (d >= 1) hot[JOIN[k]] = t < 5.6;
      });
      hot.N = true;
      gone[key("N", "a4")] = gone[key("N", "b8")] = gone[key("b7", "N")] = t < 5.6;
      node.N.style.opacity = appear;
      hud = made ? "Introduced to " + made + (made === 1 ? " phone" : " phones") : "Asking a helper";
      hud2 = "Starting from one it knew";
    } else {
      joins.forEach(function (j) { j.e.style.opacity = 0; });
      node.N.style.opacity = 1;
    }

    if (step === 1) {                                 // 2 · Go on air
      stream(0.8);
      hot.H1 = t > 1.4;
      hud = "Listeners see the helper";
      hud2 = "never your phone's address";
    }

    if (step === 2) {                                 // 3 · Pass it on
      stream(0);
      wave(KIDS, D1, 0.6, true);
      wave(KIDS, D1, 3.8, false);
      var n = Object.keys(on).length;
      hud = "Hearing you: " + n;
      hud2 = "About 100 kbit/s up per phone";
    }

    if (step === 3) {                                 // 4 · Lose a phone
      stream(0);
      var down = t >= 0.6;
      PHONES.forEach(function (p) { on[p] = true; });
      if (down) {
        off.a3 = true; delete on.a3;
        Object.keys(edges).forEach(function (k) { if (edges[k].indexOf("a3") >= 0) gone[k] = true; });
      }
      if (t < 0.6) wave(KIDS, D1, -1.2, false);
      else {
        if (t >= 1.0) LOST.forEach(function (p) { if (p !== "a3") delete on[p]; });
        var relit = {};
        var save = on; on = relit;
        wave(KIDS4, D4, 2.0, true);
        wave(KIDS4, D4, 5.0, false);
        on = save;
        Object.keys(relit).forEach(function (p) { on[p] = true; });
      }
      var n4 = Object.keys(on).length;
      hud = "Hearing you: " + n4;
      hud2 = down ? (t < 2.4 ? "Its neighbours step in" : "The rest routed around it") : "28 phones listening";
    }

    if (step === 4) {                                 // 5 · Talk privately
      hot[CHAT[0]] = hot[CHAT[1]] = true;
      dm.style.opacity = at(0, 0.6, t);
      var go = at(0.9, 2.7, t), back = at(3.6, 5.4, t);
      if (go > 0 && go < 1) seals.push(quad(cA, cC, cB, go));
      if (back > 0 && back < 1) seals.push(quad(cB, cC, cA, back));
      hud = "Sealed end to end";
      hud2 = "Only the two phones read it";
    } else dm.style.opacity = 0;

    // apply
    leg.style.opacity = showLeg ? (step === 1 ? at(0, 0.8, t) : 1) : 0;
    Object.keys(line).forEach(function (k) {
      line[k].classList.toggle("lit", !!lit[k]);
      line[k].classList.toggle("gone", !!gone[k]);
    });
    PHONES.forEach(function (p) {
      node[p].classList.toggle("on", !!on[p]);
      node[p].classList.toggle("off", !!off[p]);
      node[p].classList.toggle("hot", !!hot[p]);
    });
    node.H1.classList.toggle("hot", !!hot.H1 || (step >= 2 && step <= 3));
    xMark.style.opacity = step === 3 && t >= 0.6 ? 1 : 0;
    L.you.textContent = youLabel;
    L.you.style.opacity = step === 4 ? 0 : 1;
    you.style.opacity = step === 4 ? 0.25 : 1;
    L.nw.style.opacity = step === 0 ? 1 : 0;
    L.gone.style.opacity = step === 3 && t >= 0.6 ? 1 : 0;
    L.ca.style.opacity = L.cb.style.opacity = step === 4 ? 1 : 0;
    L.hud.textContent = hud; L.hud2.textContent = hud2;

    var i2;
    for (i2 = 0; i2 < pk.length; i2++) {
      var c = take(pool, mkPk, i2);
      c.setAttribute("cx", pk[i2].at[0]); c.setAttribute("cy", pk[i2].at[1]);
      c.setAttribute("class", "hx-pk" + (pk[i2].cls ? " " + pk[i2].cls : ""));
      c.style.display = "";
    }
    for (; i2 < pool.length; i2++) pool[i2].style.display = "none";
    for (i2 = 0; i2 < rings.length; i2++) {
      var r = take(ringPool, mkRing, i2);
      r.setAttribute("cx", rings[i2].at[0]); r.setAttribute("cy", rings[i2].at[1]); r.setAttribute("r", rings[i2].r);
      r.style.opacity = rings[i2].o; r.style.display = "";
    }
    for (; i2 < ringPool.length; i2++) ringPool[i2].style.display = "none";
    for (i2 = 0; i2 < seals.length; i2++) {
      var s = take(sealPool, mkSeal, i2);
      s.setAttribute("transform", "translate(" + seals[i2][0] + " " + seals[i2][1] + ") scale(1.25)");
      s.style.display = "";
    }
    for (; i2 < sealPool.length; i2++) sealPool[i2].style.display = "none";
  }

  // ── playing ─────────────────────────────────────────────────────────────
  var step = 0, t = 0, playing = false, userPaused = reduce, visible = false, last = 0, raf = 0;

  function show(i, time) {
    step = (i + 5) % 5; t = time;
    items.forEach(function (li, k) {
      li.classList.toggle("on", k === step);
      li.classList.toggle("done", k < step);
      li.setAttribute("aria-current", k === step ? "step" : "false");
    });
    svg.setAttribute("aria-label", items[step].textContent.replace(/\s+/g, " ").trim());
    paint();
  }
  function paint() {
    draw(step, t);
    var bar = items[step].querySelector(".bar");
    if (bar) bar.style.transform = "scaleX(" + Math.min(1, t / DUR[step]) + ")";
    items.forEach(function (li, k) { if (k !== step) li.querySelector(".bar").style.transform = "scaleX(0)"; });
  }
  function frame(now) {
    raf = 0;
    if (!playing) return;
    var dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now; t += dt;
    if (t >= DUR[step]) { show(step + 1, 0); }
    else paint();
    raf = requestAnimationFrame(frame);
  }
  function setPlaying(p) {
    playing = p;
    if (userPaused) playBtn.setAttribute("data-paused", ""); else playBtn.removeAttribute("data-paused");
    playBtn.querySelector("span").textContent = userPaused ? "Play" : "Pause";
    if (p && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function update() { setPlaying(visible && !userPaused && !document.hidden); }

  // ── wiring ──────────────────────────────────────────────────────────────
  stage.textContent = "";
  stage.appendChild(svg);
  fig.classList.add("js");
  ctl.hidden = false;
  items.forEach(function (li, k) {
    var bar = document.createElement("i");
    bar.className = "bar"; bar.setAttribute("aria-hidden", "true");
    li.appendChild(bar);
    li.tabIndex = 0;
    li.setAttribute("role", "button");
    function go() { show(k, playing ? 0 : DUR[k]); }
    li.addEventListener("click", go);
    li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
  ctl.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "play") {
      userPaused = !userPaused;
      if (!userPaused && t >= DUR[step]) show(step + 1, 0);
      update();
      if (!playing) paint();
    } else {
      show(step + (a === "next" ? 1 : -1), playing ? 0 : DUR[(step + (a === "next" ? 1 : -1) + 5) % 5]);
    }
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); }, { threshold: 0.35 }).observe(fig);
  } else visible = true;
  document.addEventListener("visibilitychange", update);
  show(0, reduce ? DUR[0] : 0);
  update();
})();
