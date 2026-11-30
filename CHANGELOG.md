# Changelog

All notable changes to the Electronics Learning site. Newest first.

## 2026-11-30

### Added
- **Arduino Part 3 complete:** 3.2 Light sensor (LDR lab, voltage divider, dark/dim/bright, smart night light test project),
  3.3 Temperature sensor (thermometer lab, reading to °C, heat warning, Fahrenheit, Freenove thermistor code, comfort thermometer test project),
  3.4 Make readings useful (noise lab, average with a for loop, raw vs average in the Serial Plotter, hysteresis lab and night light without flicker,
  smoothing, mini weather station test project with a light sensor on A0 and a TMP36 on A1).
- Simulator: each `analogRead` takes 0.1 ms; sensor sliders can add noise (`noise` on a sensor part) so averaging shows a real effect.
- **Arduino Part 3** started: Lesson 3.1 "Turn a knob" (knob lab, volts, Serial Plotter, map(), knob level meter test project).
- Simulator: analog sensors on A0–A5 (sliders while running, scripted values for checks). Task boxes: sensor sliders (knob, light, temperature) and a Serial Plotter view.
- circuit.js: potentiometer, light sensor (LDR) and TMP36 drawings; wires from the bottom header (5V, GND, A0–A5).
- **Arduino Part 2 complete:** 2.2 Many LEDs: traffic light (night-mode test project), 2.3 Dimming with PWM (PWM lab, sunrise lamp),
  2.4 Push button (pull-up lab, on/off switch), 2.5 Switch bouncing (oscilloscope demo, debounce with delay and with millis(), reliable switch).
  Every lesson has schematic + wiring diagram + wire list, Tinkercad steps, a task per part and a test project.
- **Arduino Part 2** started: Lesson 2.1 "Your first LED circuit" (LED and resistor lab, schematic with current-flow animation, wiring diagram with wire list, Tinkercad steps, 4 tasks + heartbeat test project).
- Simulator: LEDs on any pin, PWM brightness (`analogWrite`, only on ~ pins), push buttons (`digitalRead`, `INPUT_PULLUP`), loose inputs read random values,
  and scripted button presses with contact bounce for checks. Task boxes can show LEDs and press-and-hold buttons (`parts`).
- Code typed in the task editors is now coloured like the code examples (keywords, functions, text, numbers, comments).
- Tasks for Lessons 1.2–1.6: a "Your turn" task at the end of every part (19 tasks) and a test project per lesson
  (Pocket money calculator, Grade report, Star triangle, Times table on request, Morse: HI).
- The checker can run the student's code again with other values (`h.setVar`, `h.caseOut`, `r.rerun`), so both sides of an if/else are tested.
- **Code tasks with automatic checking.** `assets/arduino-sim.js` runs Arduino code in the browser (the part of the language the course teaches, with beginner error messages);
  `assets/tasks.js` adds task boxes with an editor, Run, Check (✓/✗ per requirement) and hints.
- Lesson 1.1 (sample): a "Your turn" task at the end of every part and a Test project; passing it marks the lesson done (tick on the Arduino course page).
- Every task shows the expected output in a box above its requirements.
- `tools/sim-test.js`: quick tests of the simulator with sample sketches and typical mistakes.
- **Arduino Part 1 "Code basics"**, six lessons, all with Serial Monitor output and no wiring:
  1.1 Talk to your computer (name card, bug hunt, baud rate demo) · 1.2 Variables and maths (code calculator, seconds counter, age in days)
  · 1.3 Making decisions (temperature slider, weather advice, even/odd blinker) · 1.4 Loops (loop builder, times table, rocket countdown)
  · 1.5 Type to your board (dice, playable guessing game) · 1.6 Your own functions (SOS light, functions that return).
- Code player in `assets/common.js`: runs code one line at a time with a variables table, Serial Monitor and L light.
- `tools/overlap-scan.js` now also finds badges, tags or buttons that cover text.
- `LICENSE`: CC BY-NC 4.0 (free for non-commercial teaching, with credit). Noted in README and on the dashboard footer.
- Claude Code skills in `.claude/skills/`: `new-lesson`, `check-site`, `publish-site`.
- `templates/lesson-template.html`: skeleton for new lessons with every required section.
- `tools/check_site.py` (missing links/anchors, unlinked web addresses, TODO, menu vs parts) and `tools/overlap-scan.js` (layout check at 900 px and 375 px).
- Repo housekeeping: `CLAUDE.md` (conventions and workflow), this changelog, a longer `README.md`, `.gitignore`, `.gitattributes`, a friendly `404.html` page and a site icon.
- Site published on GitHub Pages: https://skillshub-electronics.github.io/electronics-learning/
- Dashboard (`index.html`) with course cards: Basic electronics, Arduino, ARM (coming soon).
- **Basic electronics** course page (`basics/index.html`) with Lesson 1 (basic electronics), Lesson 2 (resistors in series and parallel) and the Capacitor lab.
- **Arduino** course, Part 0 "Getting ready":
  - 0.1 Install Arduino IDE 2 (Windows and Mac, clickable installer walk-throughs, IDE tour, first upload).
  - 0.2 Tinkercad: your first simulation (join a class or sign up, circuit editor tour, Code panel, Serial Monitor, mini simulator).
  - 0.3 Meet your board and breadboard (clickable Uno board, interactive breadboard with X-ray view, wiring 5V/GND).
- Shared `assets/style.css` and `assets/common.js`.

### Changed
- Lesson pages: the title goes across the full width and the cover picture is big below it; the time/kit pills under the title are removed (the "What you need" cards already say this).
- Part 2 lessons: the cover is the schematic, and every circuit has three separate drawings: schematic, wiring on the breadboard (realistic Arduino Uno + breadboard, like Tinkercad) and a pin map. New `assets/circuit.js` draws them; lessons 2.3 and 2.5 now have their own circuit drawings. On phones these drawings scroll sideways.
- Simulator: a button input without INPUT_PULLUP floats (random) when not pressed, like a real button wired to GND.
- Lessons show one part per screen with Back/Next, a progress bar and "Show all parts".
- Lesson 0.1 asks Windows or Mac first and hides the other system's steps.
- Every web address is a clickable link that opens in a new tab.
- The Arduino download drawing now matches the live page (drop-down + DOWNLOAD button, macOS 12 or newer).

### Fixed
- LED symbols in all Part 2 schematics now have the two outward arrows (light going out).
- Lesson 2.1 top picture: the GND wire now goes back to the board's GND pin, the pins are labelled (GND, ~9), the LED + and − legs are marked, and the caption is no longer cut off.
- The "✓ Done" ticks on the Arduino course page did not show, because the page did not load `assets/common.js`.
- Copy buttons no longer cover the first code line on phones.
- Basic electronics lesson 1: no sideways scroll on phones (multimeter table), and the "n / nano" labels no longer touch.
- "Show answer" buttons no longer overlap long practice questions (on phones they sit below the question).
- Part labels in the Tinkercad parts list and the editor drawing no longer overlap.
