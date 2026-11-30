/* Code tasks with automatic checking ("Your turn" and "Test project").
   Needs assets/arduino-sim.js. A page mounts a task with:

     TaskKit.mount(document.getElementById("t1"), {
       id: "arduino-1-1-turn-print",      // unique, used to save progress
       kind: "turn" | "project",          // project = the test project that completes the lesson
       title: "...", html: "<p>task text</p>",
       starter: "void setup() {\n}\n\nvoid loop() {\n}\n",
       run: { loops: 3, inputs: ["50\n"] },   // how the checker runs the code (virtual time, fast)
       input: true,                       // show a Send box for typing while the code runs live
       hints: ["...", "..."],
       checks: [ { label: "Prints ...", test: function (r) { return true | false | "hint text"; } } ]
     });

   r (given to each test): out, lines (output lines), code, clean (no comments), nostr (no comments, no strings),
   calls { "Serial.println": 2, ... }, funcs [names], ledEvents, ledOn (times the L light went on), warnings, loops.
   TaskKit.h has helpers: outIs(text), has(text), count(text), uses(name, min), codeHas(regex), comment(). */
(function () {
  "use strict";
  var S = window.ArduinoSim;
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function norm(s) { return s.replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).join("\n").replace(/\n+$/, ""); }
  function page() { return location.pathname.split("/").pop() || "index.html"; }

  var h = {
    outIs: function (txt) { return function (r) { return norm(r.out) === norm(txt); }; },
    has: function (txt) { return function (r) { return r.out.indexOf(txt) >= 0; }; },
    count: function (txt) { return function (r) { return r.out.split(txt).length - 1; }; },
    uses: function (name, min) { return function (r) { return (r.calls[name] || 0) >= (min || 1); }; },
    codeHas: function (re) { return function (r) { return re.test(r.nostr); }; },
    comment: function () { return function (r) { return /\/\/|\/\*/.test(r.code.replace(/"(?:[^"\\\n]|\\.)*"/g, "")); }; },
    /* change the starting value of a variable: setVar("score", 30) turns "int score = 72;" into "int score = 30;" */
    setVar: function (name, value) {
      var f = function (code) {
        var re = new RegExp("(\\b(?:int|long|float|byte)\\s+" + name + "\\s*=\\s*)-?[0-9.]+");
        return re.test(code) ? code.replace(re, "$1" + value) : null;
      };
      return f;
    },
    /* test that, with the variable set to value, the output contains text (and nothing else wrong) */
    caseOut: function (name, value, text, opts) {
      return function (r) {
        var rr = r.rerun(h.setVar(name, value), opts);
        if (rr.missing) return "Keep the line that makes " + name + " (for example: int " + name + " = ...;) so the checker can try other values.";
        if (rr.error) return "With " + name + " = " + value + " there is an error: " + rr.error.msg;
        return rr.out.indexOf(text) >= 0 || "With " + name + " = " + value + " the output should contain \"" + text + "\", but it is: " + (rr.lines.join(" / ") || "(nothing)");
      };
    }
  };

  function mount(el, def) {
    var key = "arduino-module:task:" + def.id, codeKey = key + ":code";
    var isProject = def.kind === "project";
    el.classList.add("taskbox");
    if (isProject) el.classList.add("project");
    el.innerHTML =
      '<div class="task-head"><span class="task-kind">' + (isProject ? "Test project" : "Your turn") + '</span>' +
      '<h3></h3><span class="task-state" aria-live="polite"></span></div>' +
      '<div class="task-text"></div>' +
      (def.example ? '<div class="task-example"><b>' + (def.exampleTitle || "Your output should look like this (example):") + '</b><pre class="want"></pre>' + (def.exampleNote ? '<p class="note-small"></p>' : "") + "</div>" : "") +
      '<div class="task-req"><b>Your code must:</b><ul></ul></div>' +
      '<div class="editor"><pre class="gutter" aria-hidden="true"></pre><div class="code-wrap"><pre class="hl" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your code"></textarea></div></div>' +
      '<div class="lab-row">' +
      '<button type="button" class="btn go t-run">▶ Run</button>' +
      '<button type="button" class="btn primary t-check">✓ Check my code</button>' +
      '<button type="button" class="btn t-hint">💡 Hint</button>' +
      '<button type="button" class="btn t-reset">⟲ Start again</button></div>' +
      '<div class="task-msg" aria-live="polite"></div>' + (def.parts ? '<div class="board-parts" aria-label="Parts connected to the board"></div>' : "") +
      '<div class="player-mon"><div class="bar"><span>' + (def.plotter ? '<span class="seg mini" role="group" aria-label="Show"><button type="button" class="t-v-mon" aria-pressed="true">Serial Monitor</button><button type="button" class="t-v-plot" aria-pressed="false">Serial Plotter</button></span>' : 'Serial Monitor') + '</span><span class="player-led" title="L light">L</span></div>' +
      '<pre class="t-out"></pre>' + (def.plotter ? '<canvas class="t-plot" width="720" height="240" hidden aria-label="Serial Plotter graph of the numbers printed"></canvas>' : '') +
      (def.input ? '<form class="sendrow"><input class="t-in" autocomplete="off" placeholder="Type here while it runs" aria-label="Type to the board"><button class="btn" type="submit">Send</button></form>' : "") +
      "</div>";
    el.querySelector("h3").textContent = def.title;
    el.querySelector(".task-text").innerHTML = def.html || "";
    if (def.example) {
      el.querySelector(".task-example .want").textContent = def.example;
      if (def.exampleNote) el.querySelector(".task-example .note-small").innerHTML = def.exampleNote;
    }
    var ul = el.querySelector(".task-req ul");
    def.checks.forEach(function (c) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="mark">○</span><span class="lbl"></span><span class="why"></span>';
      li.querySelector(".lbl").innerHTML = c.label;
      ul.appendChild(li);
    });
    var ta = el.querySelector("textarea"), gut = el.querySelector(".gutter"), out = el.querySelector(".t-out"),
        msg = el.querySelector(".task-msg"), led = el.querySelector(".player-led"), state = el.querySelector(".task-state"),
        runBtn = el.querySelector(".t-run"), live = null, hintN = 0, hl = el.querySelector(".hl");
    ta.value = store(codeKey) || def.starter || "";
    /* parts on the board: LEDs show their brightness, buttons can be held down while the code runs */
    var partsBox = el.querySelector(".board-parts"), ledEls = {}, btnPins = [], sensorVals = {};
    (def.parts || []).forEach(function (p) {
      if (p.type === "led") {
        var s = document.createElement("span");
        s.className = "vled";
        s.style.setProperty("--c", p.color || "#E2412E");
        s.innerHTML = "<i></i><small></small>";
        s.querySelector("small").textContent = (p.label || "LED") + " · pin " + p.pin;
        partsBox.appendChild(s);
        ledEls[p.pin] = s;
      } else if (p.type === "button") {
        var b = document.createElement("button");
        b.type = "button"; b.className = "vbtn";
        b.innerHTML = "<i></i><small></small>";
        b.querySelector("small").textContent = (p.label || "Button") + " · pin " + p.pin + " (hold)";
        var down = function (e) { if (e) e.preventDefault(); b.classList.add("down"); if (live) live.setButton(p.pin, true); };
        var up = function () { b.classList.remove("down"); if (live) live.setButton(p.pin, false); };
        b.addEventListener("pointerdown", down);
        ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { b.addEventListener(ev, up); });
        b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
        b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
        partsBox.appendChild(b);
        btnPins.push(p.pin);
      } else if (p.type === "sensor") {
        /* kind: "pot" (0…1023 directly), "light" (0 dark … 100 bright %), "temp" (°C, TMP36) */
        var w = document.createElement("label");
        w.className = "vsensor";
        var kind = p.kind || "pot";
        var rng = kind === "temp" ? [-10, 50, p.start != null ? p.start : 22] : kind === "light" ? [0, 100, p.start != null ? p.start : 50] : [0, 1023, p.start != null ? p.start : 512];
        w.innerHTML = '<small></small><input type="range"><span class="sv"></span>';
        w.querySelector("small").textContent = (p.label || (kind === "temp" ? "temperature" : kind === "light" ? "light" : "knob")) + " · pin A" + (p.pin - 14);
        var inp = w.querySelector("input");
        inp.min = rng[0]; inp.max = rng[1]; inp.value = rng[2];
        inp.setAttribute("aria-label", w.querySelector("small").textContent);
        var sv = w.querySelector(".sv");
        var toAnalog = function (x) {
          if (kind === "temp") return Math.round((0.5 + x / 100) / 5 * 1023);            // TMP36: 10 mV per °C, 0.5 V at 0 °C
          if (kind === "light") return Math.round(40 + x / 100 * 900);                   // LDR divider: darker = lower
          return +x;
        };
        var show = function () {
          var x = +inp.value, a = toAnalog(x);
          sv.textContent = (kind === "temp" ? x + " °C" : kind === "light" ? x + " % light" : "") + " → analogRead = " + a;
          sensorVals[p.pin] = a;
          if (live) live.setAnalog(p.pin, a);
        };
        inp.addEventListener("input", show);
        partsBox.appendChild(w);
        show();
      }
    });
    function setLed(pin, level) {
      var s = ledEls[pin];
      if (s) s.style.setProperty("--b", (level / 255).toFixed(2));
    }
    function resetParts() { Object.keys(ledEls).forEach(function (p) { setLed(+p, 0); }); }
    /* Serial Plotter: every printed line with numbers adds one point per number (several numbers = several lines) */
    var plot = el.querySelector(".t-plot"), plotBuf = "", plotData = [], PCOL = ["#2563C9", "#D9621E", "#1E8C5A", "#7A4BC2"];
    function plotReset() { plotBuf = ""; plotData = []; plotDraw(); }
    function plotFeed(txt) {
      if (!plot) return;
      plotBuf += txt;
      var parts = plotBuf.split("\n");
      plotBuf = parts.pop();
      parts.forEach(function (line) {
        var nums = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
        if (!nums.length) return;
        plotData.push(nums);
        if (plotData.length > 300) plotData.shift();
      });
      if (!plot.hidden) plotDraw();
    }
    function plotDraw() {
      if (!plot || plot.hidden) return;
      var c = plot.getContext("2d"), W = plot.width, H = plot.height, pad = 34;
      c.clearRect(0, 0, W, H); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      var all = []; plotData.forEach(function (r) { all = all.concat(r); });
      var lo = Math.min(0, Math.min.apply(null, all.length ? all : [0])), hi = Math.max.apply(null, all.length ? all : [1]);
      if (hi === lo) hi = lo + 1;
      c.strokeStyle = "#D3DFEC"; c.fillStyle = "#4A5A72"; c.font = "11px Lexend, sans-serif"; c.lineWidth = 1;
      for (var k = 0; k <= 4; k++) {
        var yv = lo + (hi - lo) * k / 4, yy = H - 10 - (H - 20) * k / 4;
        c.beginPath(); c.moveTo(pad, yy); c.lineTo(W - 6, yy); c.stroke();
        c.fillText(String(Math.round(yv * 10) / 10), 2, yy + 4);
      }
      var n = plotData.length, series = Math.max.apply(null, plotData.map(function (r) { return r.length; }).concat([0]));
      for (var sI = 0; sI < series; sI++) {
        c.strokeStyle = PCOL[sI % PCOL.length]; c.lineWidth = 2; c.beginPath();
        var started = false;
        plotData.forEach(function (r, i) {
          if (r[sI] === undefined) return;
          var x = pad + (W - pad - 6) * (n < 2 ? 0 : i / (n - 1)), y = H - 10 - (H - 20) * (r[sI] - lo) / (hi - lo);
          if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y);
        });
        c.stroke();
      }
      if (!n) { c.fillStyle = "#8C99AB"; c.fillText("Print numbers with Serial.println(...) to see a graph.", pad + 10, H / 2); }
    }
    if (plot) {
      var bMon = el.querySelector(".t-v-mon"), bPlot = el.querySelector(".t-v-plot");
      var view = function (p) {
        bMon.setAttribute("aria-pressed", p ? "false" : "true"); bPlot.setAttribute("aria-pressed", p ? "true" : "false");
        plot.hidden = !p; el.querySelector(".t-out").hidden = p; plotDraw();
      };
      bMon.addEventListener("click", function () { view(false); });
      bPlot.addEventListener("click", function () { view(true); });
    }
    resetParts();
    function gutter(errLine) {
      var n = ta.value.split("\n").length, s = "";
      for (var i = 1; i <= n; i++) s += (i === errLine ? '<b class="err">' + i + "</b>" : i) + "\n";
      gut.innerHTML = s;
      gut.scrollTop = ta.scrollTop;
      /* coloured copy of the code behind the (transparent) textarea */
      hl.innerHTML = (window.highlightArduino ? window.highlightArduino(ta.value) : esc(ta.value)) + "\n ";
      hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft;
    }
    function fit() { ta.rows = Math.min(Math.max(ta.value.split("\n").length + 1, 6), 28); }
    function showDone(done) {
      state.textContent = done ? "✓ Done" : "";
      el.classList.toggle("done", !!done);
    }
    showDone(store(key) === "done");
    gutter(); fit();
    ta.addEventListener("input", function () { store(codeKey, ta.value); gutter(); fit(); });
    ta.addEventListener("scroll", function () { gut.scrollTop = ta.scrollTop; hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; });
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input"));
      } else if (e.key === "Enter") {
        var before = ta.value.slice(0, ta.selectionStart), ind = /(^|\n)([ \t]*)[^\n]*$/.exec(before)[2];
        if (/\{\s*$/.test(before)) ind += "  ";
        e.preventDefault();
        ta.setRangeText("\n" + ind, ta.selectionStart, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input"));
      }
    });
    function stopLive() {
      if (live) { live.stop(); live = null; }
      runBtn.textContent = "▶ Run"; runBtn.className = "btn go t-run";
    }
    function showError(err) {
      gutter(err.line);
      msg.className = "task-msg bad";
      msg.innerHTML = "<b>" + (err.line ? "Line " + err.line + ": " : "") + "</b>" + esc(err.msg);
    }
    function marks(results) {
      ul.querySelectorAll("li").forEach(function (li, i) {
        var r = results ? results[i] : null;
        li.className = r === null ? "" : r === true ? "ok" : "no";
        li.querySelector(".mark").textContent = r === null ? "○" : r === true ? "✓" : "✗";
        li.querySelector(".why").textContent = typeof r === "string" ? " " + r : "";
      });
    }
    runBtn.addEventListener("click", function () {
      if (live) { stopLive(); msg.className = "task-msg"; msg.textContent = "Stopped."; return; }
      var c = S.compile(ta.value);
      out.textContent = ""; led.classList.remove("on"); marks(null); resetParts(); plotReset();
      if (!c.ok) { showError(c.error); return; }
      gutter();
      msg.className = "task-msg"; msg.textContent = "Running… press Stop to end." + (def.input ? " Type in the box below the Serial Monitor." : "") + (btnPins.length ? " Hold a button down to press it." : "");
      runBtn.textContent = "■ Stop"; runBtn.className = "btn stop t-run";
      live = S.runLive(c.prog, {
        buttons: btnPins,
        sensors: Object.keys(sensorVals).map(function (k) { return { pin: +k, value: sensorVals[k] }; }),
        noise: (def.parts || []).reduce(function (o, p) { if (p.type === "sensor" && p.noise) o[p.pin] = p.noise; return o; }, {}),
        onPin: setLed,
        onOut: function (s) { plotFeed(s); out.textContent += s; if (out.textContent.length > 20000) out.textContent = out.textContent.slice(-15000); out.scrollTop = out.scrollHeight; },
        onLed: function (on) { led.classList.toggle("on", on); },
        onNote: function (n) { out.textContent += "[" + n + "]\n"; },
        onEnd: function (err, why) {
          live = null; runBtn.textContent = "▶ Run"; runBtn.className = "btn go t-run";
          if (err) showError(err);
          else if (why === "time") { msg.className = "task-msg"; msg.textContent = "Stopped after 2 minutes."; }
        }
      });
    });
    var form = el.querySelector(".sendrow");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = el.querySelector(".t-in");
      if (live && inp.value !== "") { live.send(inp.value + "\n"); out.textContent += "> " + inp.value + "\n"; }
      else if (!live) { msg.className = "task-msg"; msg.textContent = "Press ▶ Run first, then type."; }
      inp.value = ""; inp.focus();
    });
    el.querySelector(".t-check").addEventListener("click", function () {
      stopLive();
      var c = S.compile(ta.value);
      out.textContent = ""; led.classList.remove("on");
      if (!c.ok) { showError(c.error); marks(def.checks.map(function () { return false; })); return; }
      gutter();
      var run = def.run || {};
      function fastOpts(o) {
        o = o || {};
        return { loops: o.loops || run.loops || 3, inputs: o.inputs || run.inputs, inputAtStart: run.inputAtStart, maxMs: run.maxMs,
          buttons: btnPins, presses: o.presses || run.presses, untilMs: o.untilMs || run.untilMs, analog: o.analog || run.analog };
      }
      var res = S.runFast(c.prog, fastOpts());
      out.textContent = res.out;
      plotReset(); plotFeed(res.out + "\n");
      resetParts();
      Object.keys(ledEls).forEach(function (p) { setLed(+p, res.levelAt(+p, res.time)); });
      if (res.warnings.indexOf("serial") >= 0) out.textContent += "[Nothing is shown: Serial.begin(9600); is missing in setup().]\n";
      var last = res.ledEvents.filter(function (e) { return e.pin === 13; }).pop();
      led.classList.toggle("on", !!(last && last.v));
      if (res.error) { showError(res.error); marks(def.checks.map(function () { return false; })); return; }
      var lines = norm(res.out).split("\n");
      var r = {
        out: res.out, lines: res.out ? lines : [], code: ta.value, clean: S.stripComments(ta.value), nostr: S.stripStrings(ta.value),
        calls: c.prog.calls, funcs: Object.keys(c.prog.funcs), ledEvents: res.ledEvents,
        ledOn: res.ledEvents.filter(function (e) { return e.pin === 13 && e.v; }).length,
        warnings: res.warnings, loops: res.loops, stuck: res.stuck, time: res.time, modes: res.modes,
        levelAt: res.levelAt, onCount: res.onCount, pinEvents: res.pinEvents
      };
      /* run the student's code again with a change (e.g. another value), to test other cases */
      r.rerun = function (change, opts) {
        var src = change(ta.value);
        if (src === null || src === ta.value && change.mustChange) return { missing: true, out: "", lines: [], ledOn: 0, ledEvents: [] };
        var c2 = S.compile(src);
        if (!c2.ok) return { error: c2.error, out: "", lines: [], ledOn: 0, ledEvents: [] };
        var o = opts || {};
        var rr = S.runFast(c2.prog, fastOpts(o));
        rr.lines = rr.out ? norm(rr.out).split("\n").map(function (l) { return l.trim(); }) : [];
        rr.ledOn = rr.ledEvents.filter(function (e) { return e.pin === 13 && e.v; }).length;
        rr.ledLast = (rr.ledEvents.filter(function (e) { return e.pin === 13; }).pop() || { v: 0 }).v;
        return rr;
      };
      r.ledLast = last ? last.v : 0;
      var results = def.checks.map(function (ch) {
        try { var v = ch.test(r); return v === true ? true : (typeof v === "string" ? v : false); } catch (e) { return false; }
      });
      marks(results);
      var ok = results.every(function (x) { return x === true; });
      if (res.stuck) {
        msg.className = "task-msg bad";
        msg.innerHTML = "<b>Your code never finishes.</b> Is there an endless loop (a while or for that never stops)?";
      } else if (ok) {
        msg.className = "task-msg good";
        msg.innerHTML = isProject ? "<b>🎉 Test project passed!</b> This lesson is marked as done. Great work!" : "<b>✓ Well done!</b> Everything is correct. Try it in Tinkercad or on your board too.";
        store(key, "done");
        if (isProject) store("arduino-module:lesson-done:" + page(), "done");
        showDone(true);
      } else {
        var n = results.filter(function (x) { return x !== true; }).length;
        msg.className = "task-msg bad";
        msg.innerHTML = "<b>Not yet: " + n + " thing" + (n > 1 ? "s" : "") + " to fix.</b> Look at the ✗ marks above. Compare your output with what the task asks.";
      }
    });
    el.querySelector(".t-hint").addEventListener("click", function () {
      var hs = def.hints || [];
      msg.className = "task-msg";
      msg.innerHTML = hs.length ? "<b>Hint " + (hintN % hs.length + 1) + " of " + hs.length + ":</b> " + hs[hintN % hs.length] : "No hints for this task.";
      hintN++;
    });
    el.querySelector(".t-reset").addEventListener("click", function () {
      if (ta.value !== (def.starter || "") && !window.confirm("Start again? Your code in this box will be replaced by the starting code.")) return;
      stopLive();
      ta.value = def.starter || ""; store(codeKey, ta.value);
      out.textContent = ""; msg.className = "task-msg"; msg.textContent = ""; marks(null); gutter(); fit();
    });
  }

  window.TaskKit = { mount: mount, h: h };
})();
