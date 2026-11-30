# Changelog

All notable changes to the Electronics Learning site. Newest first.

## 2026-11-30

### Added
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
- Lessons show one part per screen with Back/Next, a progress bar and "Show all parts".
- Lesson 0.1 asks Windows or Mac first and hides the other system's steps.
- Every web address is a clickable link that opens in a new tab.
- The Arduino download drawing now matches the live page (drop-down + DOWNLOAD button, macOS 12 or newer).

### Fixed
- Basic electronics lesson 1: no sideways scroll on phones (multimeter table), and the "n / nano" labels no longer touch.
- "Show answer" buttons no longer overlap long practice questions (on phones they sit below the question).
- Part labels in the Tinkercad parts list and the editor drawing no longer overlap.
