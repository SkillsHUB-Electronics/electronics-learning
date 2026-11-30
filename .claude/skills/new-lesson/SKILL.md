---
name: new-lesson
description: Create a new lesson page (or a new course) for the Electronics Learning site, following the house rules. Use when the user asks for a new lesson, the next part of a course (e.g. Arduino Part 1), or a new course such as ARM.
---

# New lesson

Follow `CLAUDE.md` in the repo root. It has the full rules; this is the order of work.

## 1. Agree on the content first
- Find the lesson in the course plan (`CLAUDE.md`, `README.md`, the course `index.html`).
- For a bigger new part, propose the lesson split (titles + one line each) and let the user choose before building.
- Source for Arduino projects: the Freenove Arduino starter kit tutorial. Write the text yourself; never copy text or pictures.

## 2. Create the file
- Copy `templates/lesson-template.html` into the course folder as `P-L-topic.html` (e.g. `arduino/1-2-variables.html`).
- Replace every `TODO`. Search for "TODO" before you finish: none may remain.
- No time/kit pills under the title.
- Keep the section order: Start here (what you need + word bank) → numbered parts → If it does not work → Practice + cheat sheet.
- One `<li>` in `nav .toc` per `section.part`, with matching `href="#id"`. `common.js` makes it one part per screen.
- Unique `data-key` for the checklist (e.g. `arduino-1-2`).

## 3. Content rules (from the user)
- Simple English for about Grade 7: short sentences, explain each new word once (word bank). Minimal theory, only what this project needs.
- Every project lesson has: cover = **schematic**; build part = **1. Schematic**, **2. Wiring on the breadboard** and **3. Pin map** as separate figures (wiring and pin map with `assets/circuit.js`) + wire table + **Tinkercad steps** + code with `Serial` output + an interactive "Try it" lab (vanilla JS, respects `prefers-reduced-motion`) + "If it does not work" checklist + practice questions.
- Arduino IDE **2** only. Students may only have Tinkercad.
- Every web address is a link: `<a class="ext" href="…" target="_blank" rel="noopener">`. Big main action: `.bigbtn`.
- Current arrows and moving dots follow conventional current (+ to −). Red wires for 5V, black for GND.
- Mock screens are drawings; say "Your screen may look a little different". Check real button names on the live site when you can.
- No logos or branding of other companies. Wrap `localStorage` in try/catch.
- Page-only CSS goes in a small `<style>` in the page; shared things go in `assets/style.css` / `assets/common.js` (then check every page).

## 3b. Tasks (from the user)
- Every part ends with a "Your turn" task, and the lesson has a Test project (`<section class="part" id="test">` before "If it does not work"). Mount them with `TaskKit.mount` (see `assets/tasks.js` and lesson 1.1).
- Every task shows the **expected output** (`example`, plus `exampleTitle` / `exampleNote`) and a short list of checks with clear labels, specific failure tips and 2–4 hints.
- Test each task with a correct and a wrong answer before publishing. If the simulator lacks a feature the lesson needs, extend `assets/arduino-sim.js` and add a case to `tools/sim-test.js`.

## 4. Wire it into the site
- Course `index.html`: turn the "soon" card into a link (`a.lesson-card`) or add a card.
- Previous lesson's `.pager a.next` → the new lesson; the new lesson's pager → previous and next.
- New course: folder + `index.html` (copy `basics/index.html` as a start), then change its dashboard card in the root `index.html` from `div.track.soon` to `a.track`.

## 5. Check and publish
- Run the `check-site` skill (links, overlap at 900 px and 375 px, console errors, click every interactive part).
- Then the `publish-site` skill (CHANGELOG, commit, push, verify live).
- Tell the user in Indonesian what was added and what you verified, with the live link.
