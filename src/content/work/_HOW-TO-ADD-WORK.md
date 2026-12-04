# How to add a project to "Our work"

Each project is one Markdown file in this folder. Files whose names start with an underscore
(like this one) are ignored.

1. Put a cover image in `images/`. A screenshot of the site is fine. Make it 16:10 and at least
   1600 × 1000 (PNG, JPG or WebP); the site resizes and compresses it automatically.
2. Copy `sample-project.md` and rename it. The file name becomes the web address:
   `harbour-coffee.md` → three35.com/work/harbour-coffee
3. Fill in the details at the top between the `---` lines:
   - `title`: the project headline
   - `client`: the business name
   - `summary`: one or two sentences for the cards
   - `services`: any of `Web design`, `Marketing`, `Consulting`, e.g. `[Web design, Marketing]`
   - `date`: launch month as `YYYY-MM` (newest projects show first)
   - `cover`: `./images/your-file.png`
   - `coverAlt`: what the image shows, for screen readers
   - `url`: the live site (optional; delete the line if there isn't one)
   - `draft`: `true` keeps it on your computer only; set `false` (or delete the line) to publish
4. Write the case study below the second `---`. `## ` starts a heading; `- ` starts a bullet.

The "Our work" section on the home page, the /work page and the "Work" link in the menu appear
on the live site automatically once at least one project is published (not a draft).
Or just send Claude the details and screenshots, and it will add the project for you.
