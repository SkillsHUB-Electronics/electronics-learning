---
name: publish-site
description: Publish changes of the Electronics Learning site to GitHub Pages - update CHANGELOG/README, commit, push to main, wait for the Pages build and verify the live site. Use when a change is finished and checked, or when the user asks to publish or update the website.
---

# Publish the site

Repo: `SkillsHUB-Electronics/electronics-learning` (public), branch `main`, GitHub Pages from `/`.
Live: https://skillshub-electronics.github.io/electronics-learning/
`gh` is logged in as SkillsHUB-Electronics on the user's PC.

## 1. Before you commit
- The `check-site` skill passed.
- `CHANGELOG.md`: add the change under today's date (newest on top; Added / Changed / Fixed).
- New lesson or course: update the course `index.html`, the dashboard card, the table in `README.md`, and the course plan in `CLAUDE.md` if it changed.

## 2. Commit and push
```
git add -A
git -c user.name="SkillsHUB-Electronics" -c user.email="336357986+SkillsHUB-Electronics@users.noreply.github.com" commit -m "<what changed>"
git push
```
End the commit message with the co-author line from the session's attribution instructions. Never put a model name in commit messages.
Pushing to `main` publishes to students at once: only push work the user asked for.

## 3. Verify live
Wait for the build, then check the pages you changed:
```
gh api repos/SkillsHUB-Electronics/electronics-learning/pages/builds/latest --jq '.status+" "+.commit[0:7]'
```
Repeat every ~10 s until it says `built <your commit>` (usually under a minute). Then open the changed pages on the live URL
(add `?v=N` to skip the cache) and check they load and work.

## 4. Tell the user
In Indonesian: what changed, the live link (direct link to the new lesson if there is one), and what you verified.
