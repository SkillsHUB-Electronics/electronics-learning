# Electronics Learning

Hands-on electronics lessons for beginners (about Grade 7), in simple English.

**Open the site:** https://skillshub-electronics.github.io/electronics-learning/

## Courses

| Folder | Course | Status |
|---|---|---|
| `basics/` | Basic electronics: quantities, units, resistors | Lessons 1–2 + capacitor lab |
| `arduino/` | Arduino: from installing the IDE to final projects | Part 0 done, Parts 1–6 coming |
| `arm/` | ARM microcontrollers | Coming soon |

## How it is built

- Plain HTML, CSS and JavaScript. No build step: open any `.html` file in a browser.
- `index.html` is the dashboard. Each course folder has its own `index.html` with the lesson list.
- `assets/style.css` and `assets/common.js` are shared by the newer lessons
  (one part per screen, step-throughs, click-to-explore pictures, checklists, code colouring).
- Published with GitHub Pages from the `main` branch.

## Adding a course or lesson

1. New course: make a folder (for example `arm/`) with an `index.html`, then turn its "Coming soon" card on the dashboard into a link.
2. New lesson: copy an existing lesson in that folder, keep the same structure, and add a card to the course `index.html`.
