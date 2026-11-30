/* Shared helpers for the Arduino beginner module.
   - .stepper      : Next / Back step-through of .frame children
   - .explore      : click a hotspot (g.hs with data-title / data-text) to show its info
   - .checklist    : "if it does not work" ticks, remembered in this browser if possible
   - pre[data-hl]  : simple Arduino code colouring + Copy button
*/
(function () {
  "use strict";

  /* ---------- step-through ---------- */
  document.querySelectorAll(".stepper").forEach(function (st) {
    var frames = st.querySelectorAll(".frame");
    if (!frames.length) return;
    var i = 0;
    var head = document.createElement("div");
    head.className = "stepper-head";
    head.innerHTML =
      '<span class="stepper-count" aria-live="polite"></span>' +
      '<span class="dotsnav" aria-hidden="true"></span>' +
      '<span><button type="button" class="btn back">&larr; Back</button> ' +
      '<button type="button" class="btn primary next">Next &rarr;</button></span>';
    var h = st.querySelector(":scope > h3");
    st.insertBefore(head, h ? h.nextSibling : st.firstChild);
    var dots = head.querySelector(".dotsnav");
    frames.forEach(function () { dots.appendChild(document.createElement("i")); });
    var back = head.querySelector(".back"), next = head.querySelector(".next");
    function show() {
      frames.forEach(function (f, k) { f.classList.toggle("on", k === i); });
      dots.querySelectorAll("i").forEach(function (d, k) { d.classList.toggle("on", k === i); });
      head.querySelector(".stepper-count").textContent = "Step " + (i + 1) + " of " + frames.length;
      back.disabled = i === 0;
      next.disabled = i === frames.length - 1;
    }
    back.addEventListener("click", function () { if (i > 0) { i--; show(); } });
    next.addEventListener("click", function () { if (i < frames.length - 1) { i++; show(); } });
    show();
  });

  /* ---------- hotspot explorer ---------- */
  document.querySelectorAll(".explore").forEach(function (ex) {
    var info = ex.querySelector(".info");
    var spots = ex.querySelectorAll(".hs");
    spots.forEach(function (h) {
      h.setAttribute("tabindex", "0");
      h.setAttribute("role", "button");
      h.setAttribute("aria-label", h.getAttribute("data-title"));
      function pick() {
        spots.forEach(function (o) { o.classList.remove("on"); });
        h.classList.add("on");
        info.innerHTML = "";
        var t = document.createElement("h4");
        t.textContent = h.getAttribute("data-title");
        info.appendChild(t);
        h.getAttribute("data-text").split("|").forEach(function (line) {
          var p = document.createElement("p");
          p.innerHTML = line;
          info.appendChild(p);
        });
      }
      h.addEventListener("click", pick);
      h.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
    });
  });

  /* ---------- checklist ---------- */
  function store(k, v) {
    try {
      if (v === undefined) return window.localStorage.getItem(k);
      window.localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  document.querySelectorAll(".checklist").forEach(function (ul) {
    var key = "arduino-module:" + (ul.getAttribute("data-key") || location.pathname);
    var saved = {};
    try { saved = JSON.parse(store(key) || "{}") || {}; } catch (e) { saved = {}; }
    var boxes = ul.querySelectorAll("input[type=checkbox]");
    var out = document.querySelector('.check-progress[data-for="' + ul.getAttribute("data-key") + '"]');
    function update() {
      var n = 0, state = {};
      boxes.forEach(function (b, k) {
        b.closest("li").classList.toggle("done", b.checked);
        if (b.checked) { n++; state[k] = 1; }
      });
      if (out) out.textContent = n + " of " + boxes.length + " checked";
      store(key, JSON.stringify(state));
    }
    boxes.forEach(function (b, k) {
      b.checked = !!saved[k];
      b.addEventListener("change", update);
    });
    update();
  });

  /* ---------- code colouring + copy ---------- */
  var KW = /^(void|int|long|float|bool|char|byte|const|unsigned|if|else|for|while|return|true|false|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|LED_BUILTIN)$/;
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function highlight(src) {
    var re = /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b(\s*\()?/g;
    var html = "", last = 0, m;
    while ((m = re.exec(src))) {
      html += esc(src.slice(last, m.index));
      if (m[1]) html += '<span class="c">' + esc(m[1]) + "</span>";
      else if (m[2]) html += '<span class="s">' + esc(m[2]) + "</span>";
      else if (m[3]) html += '<span class="n">' + m[3] + "</span>";
      else if (KW.test(m[4])) html += '<span class="k">' + m[4] + "</span>" + (m[5] || "");
      else if (m[5]) html += '<span class="f">' + m[4] + "</span>" + m[5];
      else html += m[4];
      last = re.lastIndex;
    }
    return html + esc(src.slice(last));
  }
  window.highlightArduino = highlight;

  /* ---------- code player (div.player with a <script type="application/json"> inside) ----------
     JSON: { "code": ["line 1", ...], "steps": [ { "line": 1, "out": "text", "vars": {"x": 1}, "led": true, "note": "html" } ] }
     "line" is 1-based (0 = no line). "out" is appended to the Serial Monitor (use \n for a new line).
     "vars" replaces the variable table. "led" sets the L light (omit to keep it). Pages can also call window.CodePlayer(div, data). */
  function CodePlayer(box, data) {
    box.classList.add("player");
    box.insertAdjacentHTML("beforeend",
      '<div class="player-grid"><pre class="player-code"></pre><div class="player-side">' +
      '<div class="player-vars"><b>Variables</b><table><tbody></tbody></table></div>' +
      '<div class="player-mon"><div class="bar"><span>Serial Monitor</span><span class="player-led" title="L light">L</span></div><pre aria-live="polite"></pre></div>' +
      '</div></div><p class="player-note" aria-live="polite"></p>' +
      '<div class="lab-row"><button type="button" class="btn p-reset">⟲ Start again</button>' +
      '<button type="button" class="btn p-back">&larr; Back</button>' +
      '<button type="button" class="btn primary p-next">Run next line &rarr;</button>' +
      '<button type="button" class="btn p-auto">▶ Play</button><span class="p-count"></span></div>');
    var codeEl = box.querySelector(".player-code"), mon = box.querySelector(".player-mon pre");
    var varsBox = box.querySelector(".player-vars"), tbody = varsBox.querySelector("tbody");
    var note = box.querySelector(".player-note"), led = box.querySelector(".player-led");
    var hasVars = data.steps.some(function (s) { return s.vars && Object.keys(s.vars).length; });
    if (!hasVars) varsBox.style.display = "none";
    if (!data.steps.some(function (s) { return "led" in s; })) led.style.display = "none";
    codeEl.innerHTML = data.code.map(function (l, i) {
      return '<span class="ln" data-n="' + (i + 1) + '"><i>' + (i + 1) + "</i>" + (highlight(l) || " ") + "</span>";
    }).join("");
    var i = -1, timer = null;
    function render() {
      var out = "", vars = {}, prev = {}, on = false, st = data.steps[i] || {};
      for (var k = 0; k <= i; k++) {
        var s = data.steps[k];
        if (s.out) out += s.out;
        if (s.vars) { prev = vars; vars = s.vars; }
        if ("led" in s) on = s.led;
      }
      if (!st.vars) prev = vars;
      codeEl.querySelectorAll(".ln").forEach(function (ln) { ln.classList.toggle("now", +ln.getAttribute("data-n") === st.line); });
      var now = codeEl.querySelector(".ln.now");
      if (now) codeEl.scrollTop = Math.max(0, now.offsetTop - codeEl.clientHeight / 2);
      mon.textContent = out;
      mon.scrollTop = mon.scrollHeight;
      tbody.innerHTML = Object.keys(vars).map(function (n) {
        var changed = prev[n] !== vars[n] ? ' class="chg"' : "";
        return "<tr" + changed + "><td>" + esc(n) + "</td><td>" + esc(String(vars[n])) + "</td></tr>";
      }).join("") || '<tr><td colspan="2" class="none">none yet</td></tr>';
      led.classList.toggle("on", on);
      note.innerHTML = i < 0 ? (data.intro || "Press <b>Run next line</b> to run the code one line at a time.") : (st.note || "");
      box.querySelector(".p-count").textContent = (i + 1) + " / " + data.steps.length;
      box.querySelector(".p-back").disabled = i < 0;
      box.querySelector(".p-next").disabled = i >= data.steps.length - 1;
    }
    function stop() { clearInterval(timer); timer = null; box.querySelector(".p-auto").textContent = "▶ Play"; }
    box.querySelector(".p-next").addEventListener("click", function () { stop(); if (i < data.steps.length - 1) { i++; render(); } });
    box.querySelector(".p-back").addEventListener("click", function () { stop(); if (i >= 0) { i--; render(); } });
    box.querySelector(".p-reset").addEventListener("click", function () { stop(); i = -1; render(); });
    box.querySelector(".p-auto").addEventListener("click", function () {
      if (timer) { stop(); return; }
      if (i >= data.steps.length - 1) i = -1;
      this.textContent = "❚❚ Pause";
      timer = setInterval(function () {
        if (i >= data.steps.length - 1) { stop(); return; }
        i++; render();
      }, data.speed || 900);
    });
    render();
  }
  window.CodePlayer = CodePlayer;
  document.querySelectorAll("div[data-player]").forEach(function (box) {
    var js = box.querySelector('script[type="application/json"]');
    if (js) CodePlayer(box, JSON.parse(js.textContent));
  });

  document.querySelectorAll("pre[data-hl]").forEach(function (pre) {
    var src = pre.textContent.replace(/^\n/, "");
    pre.innerHTML = highlight(src);
    var box = document.createElement("div");
    box.className = "codebox";
    pre.parentNode.insertBefore(box, pre);
    box.appendChild(pre);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = "Copy";
    btn.addEventListener("click", function () {
      function done(ok) { btn.textContent = ok ? "Copied!" : "Select and copy"; setTimeout(function () { btn.textContent = "Copy"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(src).then(function () { done(true); }, function () { done(false); });
      } else { done(false); }
    });
    box.appendChild(btn);
  });
})();

/* ---------- one part per screen ----------
   Lesson pages (they have nav .toc) show one section.part at a time with Back / Next,
   a progress bar, a link per part (#id), the last part remembered, and "Show all parts".
   Sections with data-os="win" / "mac" are skipped when the student picked the other system. */
(function () {
  "use strict";
  var toc = document.querySelector("nav .toc");
  var all = Array.prototype.slice.call(document.querySelectorAll("section.part[id]"));
  if (!toc || all.length < 2) return;
  function store(k, v) {
    try {
      if (v === undefined) return window.localStorage.getItem(k);
      window.localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  var page = location.pathname.split("/").pop() || "page";
  var partKey = "arduino-module:part:" + page, osKey = "arduino-module:os";
  document.body.classList.add("paged");

  function title(sec) {
    var a = toc.querySelector('a[href="#' + sec.id + '"]');
    return (a ? a.textContent : sec.querySelector("h2").textContent).replace(/^\d+\.\s*/, "");
  }

  var nav = toc.closest("nav"), hero = document.querySelector(".hero");
  var mini = document.createElement("div");
  mini.className = "mini-title";
  mini.innerHTML = "<b></b><span></span>";
  mini.querySelector("b").textContent = hero.querySelector(".part-num").textContent;
  mini.querySelector("span").textContent = hero.querySelector("h1").textContent;
  nav.parentNode.insertBefore(mini, nav);

  var prog = document.createElement("div");
  prog.className = "progress";
  prog.innerHTML = '<div class="lbl"><span class="t"></span><span class="n"></span></div><div class="track"><div class="fill"></div></div>';
  nav.parentNode.insertBefore(prog, nav.nextSibling);

  var sa = document.createElement("button");
  sa.type = "button";
  sa.className = "showall-btn";
  sa.textContent = "Show all parts";
  var tb = document.querySelector(".topbar");
  if (tb) tb.appendChild(sa);
  sa.addEventListener("click", function () {
    var on = !document.body.classList.contains("showall");
    document.body.classList.toggle("showall", on);
    sa.textContent = on ? "One part at a time" : "Show all parts";
    if (!on) show(cur, true);
  });

  var memOs = null;
  function os() { return memOs || store(osKey) || "both"; }
  function list() {
    var o = os();
    return all.filter(function (s) {
      var w = s.getAttribute("data-os");
      return !w || o === "both" || w === o;
    });
  }
  function step(sec, d) { var l = list(); return l[l.indexOf(sec) + d] || null; }
  var nextLesson = document.querySelector(".pager a.next");

  all.forEach(function (sec) {
    var d = document.createElement("div");
    d.className = "partnav";
    d.innerHTML = '<button type="button" class="btn back">&larr; Back</button><button type="button" class="btn primary next"></button>';
    sec.appendChild(d);
    d.querySelector(".back").addEventListener("click", function () { go(step(sec, -1)); });
    d.querySelector(".next").addEventListener("click", function () {
      var n = step(sec, 1);
      if (n) go(n);
      else if (nextLesson) location.href = nextLesson.href;
    });
  });

  var cur = null;
  function show(sec, scroll) {
    var l = list();
    if (!sec || l.indexOf(sec) < 0) sec = l[0];
    cur = sec;
    var i = l.indexOf(sec);
    all.forEach(function (s) { s.classList.toggle("current", s === sec); });
    document.body.classList.toggle("first", i === 0);
    document.body.classList.toggle("last", i === l.length - 1);
    toc.querySelectorAll("li").forEach(function (li) {
      var a = li.querySelector("a"), s = document.getElementById(a.getAttribute("href").slice(1));
      li.classList.toggle("skip", l.indexOf(s) < 0);
      if (s === sec) { a.setAttribute("aria-current", "step"); toc.scrollLeft = Math.max(0, li.offsetLeft - toc.offsetLeft - 20); } else a.removeAttribute("aria-current");
    });
    // renumber "Part N" badges and menu items so skipped parts leave no gaps
    var k = 0;
    l.forEach(function (s) {
      var badge = s.querySelector(".part-num"), a = toc.querySelector('a[href="#' + s.id + '"]');
      if (!badge || !/^Part \d+$/.test(badge.getAttribute("data-orig") || badge.textContent)) return;
      if (!badge.getAttribute("data-orig")) badge.setAttribute("data-orig", badge.textContent);
      k++;
      badge.textContent = "Part " + k;
      if (a) a.textContent = k + ". " + title(s);
    });
    prog.querySelector(".t").textContent = title(sec);
    prog.querySelector(".n").textContent = "Part " + (i + 1) + " of " + l.length;
    prog.querySelector(".fill").style.width = Math.round((i + 1) / l.length * 100) + "%";
    var pn = sec.querySelector(".partnav"), nx = step(sec, 1);
    pn.querySelector(".back").style.visibility = i === 0 ? "hidden" : "visible";
    pn.querySelector(".next").textContent = nx ? "Next: " + title(nx) + " →" : (nextLesson ? "Next lesson →" : "Finished ✓");
    store(partKey, sec.id);
    if (scroll) {
      var top = i === 0 ? 0 : mini.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo(0, Math.max(0, top));
    }
  }
  function go(sec) {
    if (!sec) return;
    if (location.hash !== "#" + sec.id) history.pushState(null, "", "#" + sec.id);
    show(sec, true);
  }
  function fromHash(scroll) {
    var h = decodeURIComponent(location.hash.slice(1));
    var t = h ? document.getElementById(h) : null;
    var sec = t ? (t.matches("section.part") ? t : t.closest("section.part")) : null;
    if (!sec && !h) { var saved = store(partKey); sec = saved ? document.getElementById(saved) : null; }
    show(sec, scroll);
    if (t && sec && t !== sec && !document.body.classList.contains("showall")) t.scrollIntoView();
  }
  window.addEventListener("hashchange", function () { fromHash(true); });
  window.addEventListener("popstate", function () { fromHash(true); });

  /* Windows / Mac choice */
  var picks = document.querySelectorAll(".os-pick button");
  function markOs() {
    picks.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-os") === os() ? "true" : "false"); });
  }
  picks.forEach(function (b) {
    b.addEventListener("click", function () { memOs = b.getAttribute("data-os"); store(osKey, b.getAttribute("data-os")); markOs(); show(cur, false); });
  });
  markOs();

  fromHash(!!location.hash);
})();

/* ---------- lesson done ticks (set by a passed test project in tasks.js) ---------- */
(function () {
  "use strict";
  document.querySelectorAll("a.lesson-card[href]").forEach(function (a) {
    var file = a.getAttribute("href").split("/").pop().split("#")[0], done = null;
    try { done = localStorage.getItem("arduino-module:lesson-done:" + file); } catch (e) { done = null; }
    if (done === "done") {
      a.classList.add("done");
      var b = a.querySelector("b");
      if (b) b.insertAdjacentHTML("afterend", '<span class="done-tag">✓ Done</span>');
    }
  });
})();
