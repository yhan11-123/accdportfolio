# Portfolio: working notes

Younhee Han's product design portfolio. Plain HTML, CSS and JS: no build step, no packages.

## Publishing
- `main` is the live site. GitHub Pages rebuilds https://accdportfolio.younheehan.com on every push to it, so work on a branch and merge only when Younhee says so.
- If a merge is not on the site after a few minutes, look at the latest "pages build and deployment" run under Actions, then at githubstatus.com. A run can stay stuck in the queue after a GitHub outage; the next merge to `main` starts a new one with everything in it.
- The repository is public. Never commit keys, contact details that are not already on the site, or unfinished work that should stay private.
- `.claude/` is not served on the site (Pages leaves out dot folders), but anyone can read it on GitHub.

## Preview and check
- `python3 .claude/tools/serve.py`, then http://localhost:8150/ (another port: add it at the end).
- `python3 .claude/tools/check.py` lists links to missing files, files over 5 MB and files that look unused. Run it before every commit.
- Look at each changed page at 1440 and 390 px wide. Scrolling on `index.html` and `wellchosen.html` is custom, so test it in Safari too.

## Pages
| Page | Own files |
|---|---|
| `index.html` home, project list | `css/site.css`, `css/mosaic.css`, `js/home.js`, `js/mosaic.js`, `js/top.js` |
| `about.html` | `css/site.css`, `js/about.js`, `js/top.js` |
| `playground.html` | `css/site.css`, `js/playground.js`, `js/sphere.js`, `js/desk-buddy-screens.js`, `js/top.js`, `playground/toolbar.*` |
| `wellchosen.html` | `css/wellchosen.css`, `css/mosaic.css`, `js/wellchosen.js`, `js/mosaic.js`, demo in `wellchosen-app/` |
| `dayone.html` | `css/dayone.css` |
| `reflow.html` | `css/reflow.css`, `js/reflow-*.js` |
| `kindle.html`, `nose.html`, `manicpanic.html`, `summerpalmtree.html` | stylesheet of the same name |
| `inner-nature.html` | everything inline (16 MB); password gate |
| `by-our-own-measure.html` | everything inline: the top bar, with the live website from `advancedi.younheehan.com` in a frame below it (Many Minds) |
| `inner-nature-mobile.html` | the phone viewer opened from a QR code, so no page links to it. Keep it. |
| `wip.html`, `same-shape.html` | redirects for old links. Keep them. |

- `css/tokens.css` is shared by the home, About, Playground and case study pages; `css/shell.css` and, except on Wellchosen, `css/reveal.css` and `js/reveal.js` are shared by the case studies.
- `js/clips.js` plays the short recordings on Kindle, Nose and Reflow only while they are on screen (`data-clip`). Use an `.mp4` for a recording, not a GIF or animated WebP.
- The seven glass screens in the Desk Buddy sphere are films in `assets/videos/desk-buddy/`: `all.mp4` holds all seven side by side for the sphere (order in `js/sphere.js`), the others play when a screen is chosen. The names are put together in the script, so check.py calls them unused. Keep them.
- Pictures named `-web` are the light copies the pages load; the full-size original sits beside them. Give page images at most 2560 px of width, `loading="lazy"` below the first screen, and `width`/`height` attributes, or the scroll reveal misjudges them.
- After changing a CSS, JS or image file, raise its `?v=` number in every page that loads it, or visitors keep the old copy.
- Open the demo at `/wellchosen-app/`; `/wellchosen-app/index.html` shows "Unmatched Route".
- `wellchosen-app/` is an exported build of the app. Do not edit it by hand. Its content policy blocks outside connections, so it runs on demo data only.

## Outside links the site depends on
- `advancedi.younheehan.com`: live pieces on Playground and the Many Minds project. Source: the `advanced-interface` repository.
- `webfromthehat-younheehan.netlify.app`: linked from It's Not Your Nose.
- `wellchosen.site`, TestFlight and the App Store: linked from Wellchosen and Reflow.
- Google Fonts: every page.
