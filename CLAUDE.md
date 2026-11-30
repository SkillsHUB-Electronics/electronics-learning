# CLAUDE.md - Electronics Learning (student website)

Static website of hands-on electronics lessons for beginners (about Grade 7). Published with GitHub Pages:
https://skillshub-electronics.github.io/electronics-learning/ (repo `SkillsHUB-Electronics/electronics-learning`, branch `main`, folder `/`).

## Working with the user
- The user writes **Indonesian**: reply in Indonesian. All page text, code, comments and docs are in **English**.
- Page text: short sentences, simple words, explain every new term once (word bank). Very hands-on; only the theory the project needs.
- For bigger new features, suggest options first and let the user choose.
- The site will grow beyond Arduino (basic electronics, Arduino, ARM later). Never name or structure things as Arduino-only.

## Layout
| Path | What |
|---|---|
| `index.html` | Dashboard: one card per course. A course that is not built yet is a `div.track.soon` card ("Coming soon"). |
| `assets/style.css` | Shared design: light theme, Lexend, grid-paper background, colour tokens on `:root`. |
| `assets/common.js` | Shared behaviour: one part per screen, step-throughs (`.stepper`/`.frame`), click-to-explore pictures (`.explore` + `g.hs[data-title][data-text]`), checklists (`ul.checklist[data-key]`), code colouring + Copy (`pre[data-hl]`), **code player** (`div[data-player]` with a `<script type="application/json">` of `code` lines and `steps` {line, out, vars, led, note}; runs code line by line with variables, Serial Monitor and L light; also `window.CodePlayer(div, data)` and `window.highlightArduino(src)`). |
| `basics/` | Basic electronics. Older pages with their own inline `<style>` (not yet on the shared assets). |
| `arduino/` | Arduino course. `index.html` lists the parts; lessons are `P-L-topic.html` (e.g. `0-1-install-arduino-ide.html`, label "Lesson 0.1"). |
| `arm/` | Planned. |

Course plan for Arduino (approved by the user): Part 0 getting ready (done) · 1 code basics via Serial Monitor (done 2026-11-30: 1.1 print, 1.2 variables, 1.3 if/else, 1.4 loops, 1.5 Serial input + guessing game, 1.6 functions + SOS) · 2 light and switches (done 2026-11-30: 2.1 LED circuit, 2.2 traffic light, 2.3 PWM, 2.4 push button, 2.5 switch bouncing) · 3 sensors (done 2026-11-30: 3.1 knob + map, 3.2 LDR night light, 3.3 TMP36 thermometer, 3.4 average/plotter/hysteresis/smoothing + weather station) · 4 sound and motion · 5 displays and inputs · 6 final projects. Derived from the Freenove Arduino starter kit tutorial.

## Lesson rules (from the user)
- **Tasks (user, 2026-11-30):** every part of a lesson ends with a **"Your turn"** task and every lesson has a **Test project** (section `#test` before "If it does not work"), both auto-checked in the page with `assets/tasks.js`. Students also try the code in Tinkercad or on a board; the page is where they check it. Results stay in the student's browser only (no teacher view yet). **Every task shows its expected output** (`example`, `exampleTitle`, `exampleNote` in the task definition), not only the list of requirements (user, 2026-11-30).
- **One part per screen.** Every `section.part[id]` becomes a screen with Back/Next, a progress bar, its own `#id` link and a "Show all parts" button (all done by `common.js` when the page has `nav .toc`). Sections with `data-os="win"` / `data-os="mac"` follow the Windows/Mac choice (`.os-pick` buttons).
- **Every web address is a clickable link**: `<a class="ext" href="…" target="_blank" rel="noopener">`. Never plain text that students must copy. Use `.bigbtn` for the main "Open …" button.
- **No overlapping text**, also at phone width (375 px). Long text must never run under a button.
- Every project lesson: schematic + wiring diagram + Tinkercad steps (students may only have Tinkercad); Arduino IDE **2**; programming taught through projects with Serial Monitor output; interactive animations on the page (no video files); an "If it does not work" checklist.
- **Pictures for project lessons (user, 2026-11-30):** the cover (hero) is the **schematic**; the build part has three separate figures: **1. Schematic**, **2. Wiring on the breadboard** (realistic Uno + breadboard, like Tinkercad) and **3. Pin map** (the Uno with the used pins marked and labelled), plus a wire table. Draw wiring and pin maps with `assets/circuit.js` (`Circuit.wiring`, `Circuit.pinmap`); put them in `<figure class="wide">` so phones can swipe. Avoid wires crossing: a wire from a pin further left must go to a target further right (nested), and use a higher `lane`. Rail holes do not exist in columns 6, 12, 18, 24, 30. **Schematic symbols must be correct:** an LED is a triangle + bar with **two arrows pointing outwards** (light going out); resistors are boxes (IEC).
- Hero: title across the full width, picture big below it. **No time/kit pills** under the title (the "What you need" cards cover that).
- Page structure: top bar (← All courses / course) → hero → part menu (`nav .toc`) → Start here (word bank) → numbered Parts → If it does not work → Practice (`<details>`) + cheat sheet → pager → footer.
- Pictures: inline SVG only. Mock screens are drawings, marked "Your screen may look a little different". Check button names against the live site (Arduino download page, Tinkercad) when possible.
- No logos or branding of other companies in drawings. Under-13 students join Tinkercad with a class code, not a personal account.
- Respect `prefers-reduced-motion`. Wrap every `localStorage` access in try/catch.
- Paths are relative (`../assets/style.css`), so the site works both on GitHub Pages and opened from disk.

## Skills and tools (use them)
| What | Where | Use when |
|---|---|---|
| `new-lesson` skill | `.claude/skills/new-lesson/` | Making a new lesson or course (starts from `templates/lesson-template.html`). |
| `check-site` skill | `.claude/skills/check-site/` | After any change: static check + local server + overlap scan + clicking through. |
| `publish-site` skill | `.claude/skills/publish-site/` | Change is done: CHANGELOG, commit, push, wait for Pages, verify live. |
| `tools/check_site.py` | `python tools/check_site.py` | Missing files/anchors, web addresses not linked, TODO left, menu vs parts mismatch. |
| `tools/overlap-scan.js` | run in the browser on the local site | Overlapping SVG labels, text spilling out of boxes, sideways scroll, "Show answer" covering text (900 px + 375 px). |
| `assets/circuit.js` | `Circuit.wiring(svg, spec)`, `Circuit.pinmap(svg, spec)` | Realistic Arduino Uno, breadboard, LEDs, resistors (colour bands from the value), buttons, numbered wires; pin map with callouts. Test page: `tools/circuit-test.html`. |
| `templates/lesson-template.html` | copy into a course folder | Skeleton of a lesson with every required section. |
| `assets/arduino-sim.js` | loaded by lessons with tasks | Arduino mini simulator (subset of the language taught; beginner error messages). Test with `node tools/sim-test.js`. |
| `assets/tasks.js` | `TaskKit.mount(el, def)` | Code tasks: editor + Run (live) + Check (fast, virtual time) + ✓/✗ per requirement + hints. `kind: "project"` marks the lesson done (tick on the course page). See lessons 1.1–1.6 for examples; `TaskKit.h.setVar(name, value)` + `r.rerun(change)` test other values. |

## Workflow
1. Edit files here (this folder is the only copy that is published; `..\module\` and the HTML files in `..\` are older originals).
2. Check in the browser through a local server, not `file://` (the browser pane cannot run page tools on files):
   `python -m http.server 8766 --bind 127.0.0.1` in this folder, then open `http://localhost:8766/`.
   Run `python tools/check_site.py` and `tools/overlap-scan.js` (see the `check-site` skill), then click through: console errors, Next/Back, interactive parts.
3. Add a line to `CHANGELOG.md` (newest on top) and update the course `index.html` / dashboard card and `README.md` if a lesson or course was added.
4. Commit and push to `main`. GitHub Pages rebuilds in about a minute; open the live link to confirm.

## Gotchas
- Large heredocs through the Bash tool can fail: write big files with the Write tool.
- After changing `assets/common.js` or `style.css`, the browser may show the cached old file: reload with a cache-busting query (`?v=2`).
- The breadboard in `arduino/0-3-…` is drawn by page JS (30 columns); the Uno pin headers are drawn by page JS too.
