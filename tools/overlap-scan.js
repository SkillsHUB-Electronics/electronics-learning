/* Overlap scan for the Electronics Learning site.
   Run inside a page of the site served by a local server (e.g. http://localhost:8766/index.html):
   paste this whole file into the browser console, or with Claude's javascript_tool run:
     await eval(await (await fetch('tools/overlap-scan.js?v=' + Date.now())).text())
   It returns a text report.

   For each page it opens the page in a hidden iframe at the given widths, switches on "Show all parts",
   opens every step-through frame and tab panel, then reports:
     - SVG <text> labels that overlap each other
     - boxes whose text spills out (buttons, menu pills, answers, cards ...)
     - pages wider than the screen (sideways scroll)
     - "Show answer" buttons that cover question text
   Add new pages to PAGES. */
(async function () {
  const PAGES = [
    "index.html",
    "basics/index.html",
    "basics/1-basic-electronics.html",
    "basics/2-resistors-series-parallel.html",
    "basics/capacitor-lab.html",
    "arduino/index.html",
    "arduino/0-1-install-arduino-ide.html",
    "arduino/0-2-tinkercad-first-simulation.html",
    "arduino/0-3-board-and-breadboard.html",
    "arduino/1-1-talk-to-your-computer.html",
    "arduino/1-2-variables-and-maths.html",
    "arduino/1-3-making-decisions.html",
    "arduino/1-4-loops.html",
    "arduino/1-5-type-to-your-board.html",
    "arduino/1-6-your-own-functions.html",
    "arduino/2-1-first-led-circuit.html",
    "arduino/2-2-traffic-light.html",
    "arduino/2-3-dimming-with-pwm.html",
    "arduino/2-4-push-button.html",
    "arduino/2-5-switch-bouncing.html",
    "arduino/3-1-turn-a-knob.html", "arduino/3-2-light-sensor.html", "arduino/3-3-temperature-sensor.html", "arduino/3-4-make-readings-useful.html"
  ];
  const WIDTHS = [900, 375];
  const root = location.origin + "/";
  const report = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const w of WIDTHS) {
    for (const p of PAGES) {
      const f = document.createElement("iframe");
      f.style.cssText = "position:fixed;left:0;top:0;width:" + w + "px;height:900px;opacity:0;pointer-events:none";
      f.src = root + p + "?scan=" + Math.random();
      document.body.appendChild(f);
      await new Promise((r) => (f.onload = r));
      await wait(700);
      const d = f.contentDocument, win = f.contentWindow;
      d.body.classList.add("showall");
      d.querySelectorAll(".stepper .frame, .paths .panel").forEach((x) => (x.style.display = "block"));
      await wait(200);
      const tag = w + "px " + p;
      if (d.documentElement.scrollWidth > w + 1) report.push(tag + ": page wider than screen (" + d.documentElement.scrollWidth + "px)");
      d.querySelectorAll("svg").forEach((svg, si) => {
        const ts = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim() && t.getBoundingClientRect().width > 0);
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
          const a = ts[i].getBoundingClientRect(), b = ts[j].getBoundingClientRect();
          const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ix > 1 && iy > 1) report.push(tag + " svg#" + si + ': "' + ts[i].textContent.trim().slice(0, 25) + '" overlaps "' + ts[j].textContent.trim().slice(0, 25) + '"');
        }
      });
      d.querySelectorAll("summary, .btn, .toc a, .lesson-card, .track, td, .info, .card, .need div, .words li, .partnav, .progress .lbl, .topbar, .bigbtn").forEach((e) => {
        if (e.closest(".toc") && w < 761) return; // the menu scrolls sideways on phones on purpose
        if (e.scrollWidth > e.clientWidth + 2) report.push(tag + ": text spills out of " + e.tagName.toLowerCase() + ' "' + e.textContent.trim().slice(0, 30) + '"');
      });
      d.querySelectorAll("summary").forEach((s) => {
        const after = win.getComputedStyle(s, "::after");
        if (after.position !== "absolute") return;
        const r = s.getBoundingClientRect(), range = d.createRange();
        range.selectNodeContents(s);
        const right = Math.max(...[...range.getClientRects()].map((x) => x.right));
        if (right > r.right - parseFloat(after.right) - parseFloat(after.width) - 4) report.push(tag + ': "Show answer" covers "' + s.textContent.trim().slice(0, 30) + '"');
      });
      // HTML: any floated or absolutely placed element (badge, tag, button) that covers text in its parent
      d.querySelectorAll(".wrap *").forEach((e) => {
        const cs = win.getComputedStyle(e);
        if (cs.float === "none" && cs.position !== "absolute") return;
        if (e.closest("svg") || cs.display === "none" || !e.getClientRects().length) return;
        const box = e.getBoundingClientRect();
        const p = e.parentElement && (e.parentElement.closest("pre, p, li, td, summary, div, section") || e.parentElement);
        if (!p || box.width < 2) return;
        const walker = d.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          if (e.contains(n) || !n.textContent.trim()) continue;
          const rg = d.createRange(); rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) {
            const ix = Math.min(r.right, box.right) - Math.max(r.left, box.left), iy = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top);
            if (ix > 2 && iy > 2) { report.push(tag + ': "' + e.textContent.trim().slice(0, 20) + '" covers text "' + n.textContent.trim().slice(0, 25) + '"'); return; }
          }
        }
      });
      f.remove();
    }
  }
  return report.length ? report.join("\n") : "No overlap problems found (" + PAGES.length + " pages x " + WIDTHS.join("/") + " px).";
})();
