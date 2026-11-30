/* Circuit drawings for the Electronics Learning site: a realistic Arduino Uno (top view),
   a breadboard, parts (LED, resistor, push button) and wires, plus a "pin map".

   Usage (inline SVG with an id, then):
     Circuit.wiring(svgElement, {
       uno: { x: 10, y: 60 },                       // board position
       bb:  { x: 330, y: 50, cols: 30 },            // breadboard position
       parts: [ { type: "res", from: "3c", to: "7c", ohm: 220, label: "R1" },
                { type: "led", anode: "7e", cathode: "8e", color: "#E2412E", label: "LED1" },
                { type: "button", a: "4e", b: "6e", label: "S1" } ],   // button across the gap: legs in a/b columns, rows e and f
       wires: [ { from: "D9", to: "3a", color: "#D9621E", lane: 1, n: 1 },  // n = number badge
                { from: "8a", to: "T-8", color: "#1B2A41", n: 2 },
                { from: "GND", to: "T-28", color: "#1B2A41", lane: 0, n: 3 } ]
     });
     Circuit.pinmap(svgElement, { pins: [ { pin: "D9", text: "LED circuit (through 220 Ω)", color: "#D9621E" }, ... ] });

   Holes: "<column><row>" like "7e" (rows a–j), rails: "T-5", "T+5" (top), "B+5", "B-5" (bottom).
   Uno pins: D0–D13, A0–A5, GND (top header), GND2 / GND3 (power header), 5V, 3V3, VIN, AREF, SDA, SCL. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, a, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------------- Arduino Uno (local size 270 × 200) ---------------- */
  var TOP1 = ["SCL", "SDA", "AREF", "GND", "D13", "D12", "D11", "D10", "D9", "D8"];
  var TOP2 = ["D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0"];
  var BOT1 = ["NC", "IOREF", "RESET", "3V3", "5V", "GND2", "GND3", "VIN"];
  var BOT2 = ["A0", "A1", "A2", "A3", "A4", "A5"];
  var PWM = { D3: 1, D5: 1, D6: 1, D9: 1, D10: 1, D11: 1 };
  function label(p) {
    if (p === "D1") return "TX 1"; if (p === "D0") return "RX 0";
    if (p === "GND2" || p === "GND3") return "GND"; if (p === "3V3") return "3.3V"; if (p === "NC") return "";
    if (p[0] === "D") return (PWM[p] ? "~" : "") + p.slice(1);
    return p;
  }
  function unoPins() {
    var m = {};
    TOP1.forEach(function (p, i) { m[p] = [86 + i * 10, 10, "top"]; });
    TOP2.forEach(function (p, i) { m[p] = [190 + i * 10, 10, "top"]; });
    BOT1.forEach(function (p, i) { m[p] = [108 + i * 10, 190, "bot"]; });
    BOT2.forEach(function (p, i) { m[p] = [196 + i * 10, 190, "bot"]; });
    return m;
  }
  var PINS = unoPins();
  function drawUno(parent, x, y, s, highlight) {
    var g = el("g", { transform: "translate(" + x + "," + y + ") scale(" + (s || 1) + ")" }, parent);
    el("rect", { x: 0, y: 0, width: 270, height: 200, rx: 10, fill: "#00878F", stroke: "#006A71", "stroke-width": 1.5 }, g);
    [[16, 190], [66, 10], [244, 44], [258, 182]].forEach(function (h) { el("circle", { cx: h[0], cy: h[1], r: 5, fill: "#fff", stroke: "#D9B54A", "stroke-width": 1.5 }, g); });
    // USB-B and power jack
    el("rect", { x: -14, y: 26, width: 54, height: 48, rx: 2, fill: "#C5CCD6", stroke: "#8C99AB", "stroke-width": 1.5 }, g);
    el("rect", { x: -6, y: 36, width: 34, height: 28, rx: 2, fill: "#AEB6C2" }, g);
    el("rect", { x: -8, y: 138, width: 48, height: 42, rx: 3, fill: "#1B2A41" }, g);
    el("circle", { cx: 12, cy: 159, r: 10, fill: "#2E3B4E" }, g);
    el("circle", { cx: 12, cy: 159, r: 3, fill: "#C5CCD6" }, g);
    // reset button, small chips, crystal
    el("rect", { x: 14, y: 6, width: 18, height: 18, rx: 2, fill: "#D3DFEC" }, g);
    el("circle", { cx: 23, cy: 15, r: 6, fill: "#C62F2F" }, g);
    el("text", { x: 36, y: 18, "font-size": 6, fill: "#fff", "font-weight": 700 }, g, "RESET");
    el("rect", { x: 56, y: 70, width: 20, height: 20, rx: 2, fill: "#1B2A41" }, g);
    el("rect", { x: 92, y: 98, width: 26, height: 10, rx: 5, fill: "#D3DFEC" }, g);
    el("rect", { x: 46, y: 140, width: 26, height: 22, rx: 2, fill: "#1B2A41" }, g);
    // main chip (DIP)
    el("rect", { x: 138, y: 120, width: 112, height: 28, rx: 2, fill: "#1B2A41" }, g);
    el("circle", { cx: 146, cy: 134, r: 3, fill: "#3B4656" }, g);
    for (var k = 0; k < 14; k++) { el("rect", { x: 142 + k * 7.6, y: 116, width: 3, height: 4, fill: "#B8C2CF" }, g); el("rect", { x: 142 + k * 7.6, y: 148, width: 3, height: 4, fill: "#B8C2CF" }, g); }
    el("text", { x: 196, y: 137, "font-size": 7, fill: "#8C99AB", "text-anchor": "middle", "letter-spacing": 0.5 }, g, "ATMEGA328P");
    // ICSP
    el("rect", { x: 250, y: 82, width: 14, height: 22, rx: 1, fill: "#1B2A41" }, g);
    // LEDs
    el("rect", { x: 112, y: 52, width: 8, height: 5, rx: 1, fill: "#F2C230" }, g); el("text", { x: 124, y: 57, "font-size": 6, fill: "#fff", "font-weight": 700 }, g, "L");
    el("rect", { x: 112, y: 62, width: 8, height: 5, rx: 1, fill: "#F2A830" }, g); el("text", { x: 124, y: 67, "font-size": 6, fill: "#fff", "font-weight": 700 }, g, "TX");
    el("rect", { x: 112, y: 72, width: 8, height: 5, rx: 1, fill: "#F2A830" }, g); el("text", { x: 124, y: 77, "font-size": 6, fill: "#fff", "font-weight": 700 }, g, "RX");
    el("rect", { x: 232, y: 60, width: 8, height: 5, rx: 1, fill: "#5BE37D" }, g); el("text", { x: 244, y: 65, "font-size": 6, fill: "#fff", "font-weight": 700 }, g, "ON");
    el("text", { x: 196, y: 100, "font-size": 24, fill: "#fff", "text-anchor": "middle", "font-weight": 800 }, g, "UNO");
    el("text", { x: 172, y: 50, "font-size": 6.5, fill: "#E0F3F4", "text-anchor": "middle", "font-weight": 700 }, g, "DIGITAL (PWM ~)");
    // headers
    el("rect", { x: 80, y: 3, width: 102, height: 14, fill: "#1B2A41" }, g);
    el("rect", { x: 184, y: 3, width: 82, height: 14, fill: "#1B2A41" }, g);
    el("rect", { x: 102, y: 183, width: 82, height: 14, fill: "#1B2A41" }, g);
    el("rect", { x: 190, y: 183, width: 62, height: 14, fill: "#1B2A41" }, g);
    Object.keys(PINS).forEach(function (p) {
      var q = PINS[p], hi = highlight && highlight[p];
      el("rect", { x: q[0] - 3, y: q[1] - 3, width: 6, height: 6, fill: hi ? hi : "#D9B54A" }, g);
      var t = label(p);
      if (!t) return;
      if (q[2] === "top") el("text", { x: q[0] + 2.2, y: 22, "font-size": 6, fill: hi ? "#FFE45C" : "#fff", "font-weight": 700, transform: "rotate(90 " + (q[0] + 2.2) + " 22)" }, g, t);
      else el("text", { x: q[0] + 2.2, y: 178, "font-size": 6, fill: hi ? "#FFE45C" : "#fff", "font-weight": 700, transform: "rotate(-90 " + (q[0] + 2.2) + " 178)" }, g, t);
    });
    return g;
  }

  /* ---------------- breadboard ---------------- */
  var ROWS = "abcdefghij";
  function bbGeom(cols) {
    return {
      cols: cols, w: 52 + (cols - 1) * 14, h: 256,
      x: function (c) { return 26 + (c - 1) * 14; },
      rowY: function (r) { var i = ROWS.indexOf(r); return i < 5 ? 56 + i * 14 : 142 + (i - 5) * 14; },
      rail: { "T-": 16, "T+": 30, "B+": 224, "B-": 238 }
    };
  }
  function hole(G, name) {
    var m = /^(T-|T\+|B\+|B-)(\d+)$/.exec(name);
    if (m) return [G.x(+m[2]), G.rail[m[1]]];
    var h = /^(\d+)([a-j])$/.exec(name);
    if (!h) throw new Error("Unknown hole " + name);
    return [G.x(+h[1]), G.rowY(h[2])];
  }
  function drawBB(parent, x, y, cols) {
    var G = bbGeom(cols || 30), g = el("g", { transform: "translate(" + x + "," + y + ")" }, parent);
    el("rect", { x: 0, y: 0, width: G.w, height: G.h, rx: 8, fill: "#F4F1EA", stroke: "#C9C2B3", "stroke-width": 1.5 }, g);
    el("rect", { x: 0, y: 120, width: G.w, height: 14, fill: "#E3DDD0" }, g);
    el("line", { x1: 14, y1: 7, x2: G.w - 14, y2: 7, stroke: "#2563C9", "stroke-width": 2 }, g);
    el("line", { x1: 14, y1: 39, x2: G.w - 14, y2: 39, stroke: "#C62F2F", "stroke-width": 2 }, g);
    el("line", { x1: 14, y1: 215, x2: G.w - 14, y2: 215, stroke: "#C62F2F", "stroke-width": 2 }, g);
    el("line", { x1: 14, y1: 247, x2: G.w - 14, y2: 247, stroke: "#2563C9", "stroke-width": 2 }, g);
    [["−", 16, "#2563C9"], ["+", 30, "#C62F2F"], ["+", 224, "#C62F2F"], ["−", 238, "#2563C9"]].forEach(function (r) {
      el("text", { x: 8, y: r[1] + 4, "font-size": 11, "font-weight": 700, fill: r[2], "text-anchor": "middle" }, g, r[0]);
      el("text", { x: G.w - 8, y: r[1] + 4, "font-size": 11, "font-weight": 700, fill: r[2], "text-anchor": "middle" }, g, r[0]);
    });
    var holes = el("g", { fill: "#3B4656" }, g);
    for (var c = 1; c <= G.cols; c++) {
      var hx = G.x(c);
      for (var r = 0; r < 10; r++) el("rect", { x: hx - 2.5, y: G.rowY(ROWS[r]) - 2.5, width: 5, height: 5, rx: 1 }, holes);
      if (c % 6 !== 0) ["T-", "T+", "B+", "B-"].forEach(function (k) { el("rect", { x: hx - 2.5, y: G.rail[k] - 2.5, width: 5, height: 5, rx: 1 }, holes); });
      if (c === 1 || c % 5 === 0) {
        el("text", { x: hx, y: 48, "font-size": 7, fill: "#8A8270", "text-anchor": "middle" }, g, String(c));
        el("text", { x: hx, y: 210, "font-size": 7, fill: "#8A8270", "text-anchor": "middle" }, g, String(c));
      }
    }
    for (var i = 0; i < 10; i++) {
      el("text", { x: 14, y: G.rowY(ROWS[i]) + 2.5, "font-size": 7, fill: "#8A8270", "text-anchor": "middle" }, g, ROWS[i]);
      el("text", { x: G.w - 14, y: G.rowY(ROWS[i]) + 2.5, "font-size": 7, fill: "#8A8270", "text-anchor": "middle" }, g, ROWS[i]);
    }
    return G;
  }

  var BAND = ["#1B1B1B", "#7A4B1C", "#C62F2F", "#E8792B", "#F2C230", "#2EA44F", "#2563C9", "#7A4BC2", "#8C99AB", "#FFFFFF"];
  function bands(ohm) {
    var e = 0, v = ohm;
    while (v >= 100) { v = v / 10; e++; }
    v = Math.round(v);
    return [BAND[Math.floor(v / 10)], BAND[v % 10], BAND[e]];
  }

  function drawPart(g, G, ox, oy, p) {
    function H(n) { var q = hole(G, n); return [ox + q[0], oy + q[1]]; }
    if (p.type === "res") {
      var a = H(p.from), b = H(p.to), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.min(30, Math.hypot(b[0] - a[0], b[1] - a[1]) - 10);
      var horiz = Math.abs(b[1] - a[1]) < 1;
      el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#8C99AB", "stroke-width": 2.5 }, g);
      var body = el("g", { transform: "translate(" + mx + "," + my + ")" + (horiz ? "" : " rotate(90)") }, g);
      el("rect", { x: -len / 2, y: -5.5, width: len, height: 11, rx: 4, fill: "#E8D3A8", stroke: "#8C6D3A" }, body);
      bands(p.ohm || 220).forEach(function (c, i) { el("rect", { x: -len / 2 + 5 + i * 5, y: -5.5, width: 3, height: 11, fill: c }, body); });
      el("rect", { x: len / 2 - 8, y: -5.5, width: 3, height: 11, fill: "#C9A227" }, body);
      [a, b].forEach(function (q) { el("circle", { cx: q[0], cy: q[1], r: 2.8, fill: "#8C99AB" }, g); });
      if (p.label) el("text", { x: mx, y: my - 9, "font-size": 8, "font-weight": 700, fill: "#5C4A2A", "text-anchor": "middle", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, p.label + (p.ohm ? " " + (p.ohm >= 1000 ? p.ohm / 1000 + "k" : p.ohm) + "Ω" : ""));
    } else if (p.type === "led") {
      var an = H(p.anode), ca = H(p.cathode), cx = (an[0] + ca[0]) / 2, up = p.up !== false ? -1 : 1, cy = an[1] + up * 16;
      el("path", { d: "M" + an[0] + " " + an[1] + " L" + (cx - 3) + " " + cy, stroke: "#8C99AB", "stroke-width": 2.5 }, g);
      el("path", { d: "M" + ca[0] + " " + ca[1] + " L" + (cx + 3) + " " + cy, stroke: "#8C99AB", "stroke-width": 2.5 }, g);
      el("circle", { cx: cx, cy: cy, r: 10, fill: p.color || "#E2412E", stroke: "#1B2A41", "stroke-width": 1.5, opacity: 0.95 }, g);
      el("path", { d: "M" + (cx + 7) + " " + (cy - 7) + " V" + (cy + 7), stroke: "#1B2A41", "stroke-width": 1.5 }, g); // flat side = cathode
      el("circle", { cx: cx - 3, cy: cy - 3, r: 3, fill: "#fff", opacity: 0.5 }, g);
      [an, ca].forEach(function (q) { el("circle", { cx: q[0], cy: q[1], r: 2.8, fill: "#8C99AB" }, g); });
      el("text", { x: an[0] - 4, y: an[1] + up * -6 + 3, "font-size": 9, "font-weight": 800, fill: "#C62F2F", "text-anchor": "end", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, "+");
      if (p.label) el("text", { x: cx, y: cy + up * 18 + 3, "font-size": 8, "font-weight": 700, fill: "#1B2A41", "text-anchor": "middle", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, p.label);
    } else if (p.type === "pot" || p.type === "tmp36") {
      /* three legs in one row, e.g. legs: ["3h", "4h", "5h"]; body drawn above the legs (towards the middle gap) */
      var L = p.legs.map(H), mx3 = (L[0][0] + L[2][0]) / 2, top3 = L[0][1] - 26;
      L.forEach(function (q) { el("line", { x1: q[0], y1: q[1], x2: q[0], y2: top3 + 16, stroke: "#8C99AB", "stroke-width": 2.5 }, g); });
      if (p.type === "pot") {
        el("rect", { x: mx3 - 17, y: top3 - 14, width: 34, height: 30, rx: 5, fill: "#2563C9", stroke: "#1B2A41", "stroke-width": 1.5 }, g);
        el("circle", { cx: mx3, cy: top3 + 1, r: 10, fill: "#E9EDF2", stroke: "#1B2A41", "stroke-width": 1.5 }, g);
        el("line", { x1: mx3, y1: top3 + 1, x2: mx3 + 6, y2: top3 - 7, stroke: "#1B2A41", "stroke-width": 2.5 }, g);
      } else {
        el("path", { d: "M" + (mx3 - 15) + " " + (top3 + 14) + " V" + (top3 - 2) + " a15 15 0 0 1 30 0 V" + (top3 + 14) + " Z", fill: "#1B2A41" }, g);
        el("text", { x: mx3, y: top3 + 10, "font-size": 6, fill: "#B8C2CF", "text-anchor": "middle", "font-weight": 700 }, g, "TMP36");
      }
      L.forEach(function (q) { el("circle", { cx: q[0], cy: q[1], r: 2.8, fill: "#8C99AB" }, g); });
      if (p.label) el("text", { x: mx3 + 22, y: top3 - 6, "font-size": 8, "font-weight": 700, fill: "#1B2A41", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, p.label);
      if (p.pins) p.pins.forEach(function (t, i) { el("text", { x: L[i][0], y: L[i][1] + 12, "font-size": 6.5, "font-weight": 700, fill: "#5C4A2A", "text-anchor": "middle", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, t); });
    } else if (p.type === "ldr") {
      var la = H(p.from), lb = H(p.to), lmx = (la[0] + lb[0]) / 2, lmy = (la[1] + lb[1]) / 2;
      el("line", { x1: la[0], y1: la[1], x2: lb[0], y2: lb[1], stroke: "#8C99AB", "stroke-width": 2.5 }, g);
      el("circle", { cx: lmx, cy: lmy, r: 10, fill: "#F2D3A0", stroke: "#8C6D3A", "stroke-width": 1.5 }, g);
      el("path", { d: "M" + (lmx - 6) + " " + (lmy - 5) + " h12 M" + (lmx - 6) + " " + (lmy - 1.5) + " h12 M" + (lmx - 6) + " " + (lmy + 2) + " h12 M" + (lmx - 6) + " " + (lmy + 5.5) + " h12", stroke: "#C0392B", "stroke-width": 1.4 }, g);
      [la, lb].forEach(function (q) { el("circle", { cx: q[0], cy: q[1], r: 2.8, fill: "#8C99AB" }, g); });
      if (p.label) el("text", { x: lmx, y: lmy - 13, "font-size": 8, "font-weight": 700, fill: "#5C4A2A", "text-anchor": "middle", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, p.label);
    } else if (p.type === "button") {
      var ca2 = +/^\d+/.exec(p.a)[0], cb = +/^\d+/.exec(p.b)[0];
      var tl = H(ca2 + "e"), br = H(cb + "f");
      el("rect", { x: tl[0] - 6, y: tl[1] - 6, width: br[0] - tl[0] + 12, height: br[1] - tl[1] + 12, rx: 4, fill: "#B8C2CF", stroke: "#1B2A41", "stroke-width": 1.5 }, g);
      el("circle", { cx: (tl[0] + br[0]) / 2, cy: (tl[1] + br[1]) / 2, r: Math.min(br[0] - tl[0], br[1] - tl[1]) / 2 - 1, fill: "#1B2A41" }, g);
      [ca2 + "e", cb + "e", ca2 + "f", cb + "f"].forEach(function (n) { var q = H(n); el("circle", { cx: q[0], cy: q[1], r: 2.8, fill: "#8C99AB" }, g); });
      if (p.label) el("text", { x: br[0] + 10, y: (tl[1] + br[1]) / 2 + 3, "font-size": 8, "font-weight": 700, fill: "#1B2A41", "paint-order": "stroke", stroke: "#F4F1EA", "stroke-width": 3 }, g, p.label);
    }
  }

  function wiring(svg, spec) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var vb = (svg.getAttribute("viewBox") || "0 0 800 360").split(/\s+/).map(Number);
    el("rect", { x: vb[0], y: vb[1], width: vb[2], height: vb[3], fill: "#fff" }, svg);
    var u = spec.uno, b = spec.bb;
    drawUno(svg, u.x, u.y, 1, spec.highlight);
    var G = drawBB(svg, b.x, b.y, b.cols || 30);
    var partsG = el("g", {}, svg), wiresG = el("g", { fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, svg), dots = el("g", {}, svg), badges = el("g", {}, svg);
    function P(name) {
      if (PINS[name]) return { x: u.x + PINS[name][0], y: u.y + PINS[name][1], pin: PINS[name][2] };
      var q = hole(G, name); return { x: b.x + q[0], y: b.y + q[1], pin: null };
    }
    var top = Math.min(u.y, b.y);
    (spec.wires || []).forEach(function (w) {
      var A = P(w.from), B = P(w.to), d;
      if (A.pin === "top") {
        var ly = top - 10 - (w.lane || 0) * 9;
        d = "M" + A.x + " " + A.y + " V" + ly + " H" + B.x + " V" + B.y;
      } else if (A.pin === "bot") {
        var by = Math.max(u.y + 200, b.y + G.h) + 10 + (w.lane || 0) * 9;
        d = "M" + A.x + " " + A.y + " V" + by + " H" + B.x + " V" + B.y;
      } else if (Math.abs(A.x - B.x) < 1) {
        d = "M" + A.x + " " + A.y + " V" + B.y;
      } else {
        d = "M" + A.x + " " + A.y + " V" + (A.y + (B.y - A.y) / 2) + " H" + B.x + " V" + B.y;
      }
      el("path", { d: d, stroke: "#00000033", "stroke-width": 6.5, transform: "translate(1,1.5)" }, wiresG);
      el("path", { d: d, stroke: w.color || "#1B2A41", "stroke-width": 4.5 }, wiresG);
      [A, B].forEach(function (q) { el("circle", { cx: q.x, cy: q.y, r: 3.2, fill: w.color || "#1B2A41", stroke: "#fff", "stroke-width": 1 }, dots); });
      if (w.n) {
        var bx, byy;
        if (A.pin === "top") { bx = (A.x + B.x) / 2; byy = top - 10 - (w.lane || 0) * 9; }
        else if (A.pin === "bot") { bx = (A.x + B.x) / 2; byy = Math.max(u.y + 200, b.y + G.h) + 10 + (w.lane || 0) * 9; }
        else { bx = B.x + 12; byy = (A.y + B.y) / 2; }
        if (w.badge) { bx = w.badge[0]; byy = w.badge[1]; }
        el("circle", { cx: bx, cy: byy, r: 8, fill: w.color || "#1B2A41", stroke: "#fff", "stroke-width": 1.5 }, badges);
        el("text", { x: bx, y: byy + 3.5, "font-size": 10, "font-weight": 800, fill: "#fff", "text-anchor": "middle" }, badges, String(w.n));
      }
    });
    (spec.parts || []).forEach(function (p) { drawPart(partsG, G, b.x, b.y, p); });
    svg.insertBefore(partsG, wiresG.nextSibling); // parts on top of wires, under the dots and badges
    svg.appendChild(dots); svg.appendChild(badges);
  }

  /* ---------------- pin map: the board bigger, used pins marked, with labels ---------------- */
  function pinmap(svg, spec) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var vb = (svg.getAttribute("viewBox") || "0 0 800 420").split(/\s+/).map(Number), W = vb[2], Hh = vb[3];
    el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#fff" }, svg);
    var s = spec.scale || 2, ux = (W - 270 * s) / 2, uy = spec.y != null ? spec.y : (Hh - 200 * s) / 2;
    var hi = {};
    spec.pins.forEach(function (p) { hi[p.pin] = p.color || "#D9621E"; });
    drawUno(svg, ux, uy, s, hi);
    var tops = spec.pins.filter(function (p) { return PINS[p.pin][2] === "top"; }).sort(function (a, b) { return PINS[a.pin][0] - PINS[b.pin][0]; });
    var bots = spec.pins.filter(function (p) { return PINS[p.pin][2] === "bot"; }).sort(function (a, b) { return PINS[a.pin][0] - PINS[b.pin][0]; });
    function place(list, isTop) {
      var n = list.length, boxW = Math.min(200, (W - 20) / Math.max(n, 1) - 10);
      var items = list.map(function (p, i) {
        return { p: p, px: ux + PINS[p.pin][0] * s, py: uy + PINS[p.pin][1] * s, bx: 10 + (W - 20) * (i + 0.5) / n };
      });
      /* give each line its own height so lines never run on top of each other:
         lines going right: the left-most is furthest from the board; lines going left: the right-most is */
      var right = items.filter(function (q) { return q.bx >= q.px; }).sort(function (a, b) { return a.px - b.px; });
      var left = items.filter(function (q) { return q.bx < q.px; }).sort(function (a, b) { return b.px - a.px; });
      right.forEach(function (q, k) { q.lv = k; }); left.forEach(function (q, k) { q.lv = k; });
      items.forEach(function (q) {
        var p = q.p, c = p.color || "#D9621E", byy = isTop ? 14 : Hh - 54;
        var hy = isTop ? byy + 48 + q.lv * 7 : byy - 8 - q.lv * 7;
        el("path", { d: "M" + q.px + " " + q.py + " V" + hy + " H" + q.bx + " V" + (isTop ? byy + 40 : byy), stroke: c, "stroke-width": 2.5, fill: "none" }, svg);
        el("circle", { cx: q.px, cy: q.py, r: 6, fill: "none", stroke: c, "stroke-width": 2.5 }, svg);
        el("rect", { x: q.bx - boxW / 2, y: byy, width: boxW, height: 40, rx: 8, fill: "#fff", stroke: c, "stroke-width": 2 }, svg);
        el("text", { x: q.bx, y: byy + 16, "font-size": 12, "font-weight": 800, fill: c, "text-anchor": "middle" }, svg, label(p.pin) === "GND" ? "GND" : "pin " + label(p.pin));
        el("text", { x: q.bx, y: byy + 31, "font-size": 10.5, fill: "#1B2A41", "text-anchor": "middle" }, svg, p.text);
      });
    }
    place(tops, true); place(bots, false);
  }

  window.Circuit = { wiring: wiring, pinmap: pinmap, drawUno: drawUno, pins: PINS };
})();
