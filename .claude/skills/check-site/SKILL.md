---
name: check-site
description: Check the Electronics Learning site before publishing - broken links, plain-text web addresses, leftover TODOs, overlapping or spilling text at desktop and phone width, console errors, and the interactive parts. Use after any change to a page, assets/style.css or assets/common.js.
---

# Check the site

The user notices overlapping text and misaligned labels. Do all steps; report what you checked.

## 1. Static check (fast, no browser)
```
python tools/check_site.py
```
Fix everything it lists (missing files or anchors, web addresses that are not links, TODO, menu vs parts mismatch).

## 2. Serve locally
The browser pane cannot run page tools on `file://`, so start a server in the repo root (in the background):
```
python -m http.server 8766 --bind 127.0.0.1
```
Open `http://localhost:8766/index.html` in the built-in browser. Stop the server when done.

## 3. Overlap scan (desktop 900 px + phone 375 px)
- Add any new page to `PAGES` in `tools/overlap-scan.js`.
- On a page of the local site run with `javascript_tool`: `await eval(await (await fetch('tools/overlap-scan.js?v=' + Date.now())).text())`. It must report "No overlap problems found".
- The scan cannot see everything: also look at screenshots of every new drawing (zoom into busy areas) and at the page with the `mobile` viewport preset. Reset the viewport to `desktop` afterwards.

## 4. Behaviour
- `read_console_messages` with `onlyErrors`: none (a missing favicon 404 is the only acceptable one).
- Click through the lesson with Back/Next; open a part by its `#id` link; try "Show all parts"; for 0.1 try the Windows/Mac choice.
- Use every interactive part once (step-throughs, hotspots, labs, simulators, checklists, Copy buttons).
- After editing `assets/*`, reload with `?v=N` so the browser does not use the cached file.

## 5. Report
Say which pages and widths you checked and anything you could not check (for example real hardware, or a live third-party page that changed).
