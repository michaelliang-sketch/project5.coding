# Manifest.

A vision-board website that feels like writing a letter to your future self.
Plain HTML, CSS and JavaScript. No build step, no frameworks.

## Files

| File / folder | What it is |
| --- | --- |
| `index.html` | The page skeleton: fonts, a decorative background, and an empty `<main id="app">`. |
| `styles.css` | All styling. Numbered banners mark each section (see "Reading the CSS"). |
| `script.js` | All behaviour. Numbered banners mark each section (see "Reading the JavaScript"). |
| `assets/` | Textures (paper grain, cork background, envelope parts). |

## Run it

Browsers block some features (like exporting images) when a page is opened by double-clicking
the file, so serve the folder instead:

- VS Code: install the **Live Server** extension, right-click `index.html`, choose *Open with Live Server*.
- Or in a terminal inside this folder: `python3 -m http.server 8000`, then open <http://localhost:8000>.

## Put it on GitHub Pages

1. Push this folder's contents to a GitHub repository (keep `index.html` at the top level).
2. Repository **Settings -> Pages -> Deploy from a branch -> `main` / root**.
3. Your site appears at `https://<username>.github.io/<repository>/`.

## How the app works

The whole app is one object, `st`, plus a function `render()` that draws a screen from it.

```
st.step = -1   title page            renderIntro()
st.step = 0-3  the four questions    renderQ()
st.step = 98   "writing your letter" (loading screen)
st.step = 99   the vision board      renderBoard()
```

Changing screens means changing `st.step` and calling `render()`.
Your board is saved in the browser's `localStorage` under the key `vb3`.

### Reading the JavaScript (`script.js`)

1. **DATA** - the questions, life areas, colors, fonts, and search sites.
2. **STATE + SMALL HELPERS** - `st`, `el()` (make an element), date and URL helpers.
3. **TITLE PAGE** - the kraft envelope.
4. **ANIMATION HELPERS** - wind streaks (`whoosh`) and the name that flies into the greeting.
5. **THE FOUR QUESTIONS** - `renderQ()`.
6. **GENERATING THE BOARD** - turns answers into goals and link ideas.
7. **BOARD HELPERS** - card layout, photos, captions.
8. **EXPORT** - canvas drawing, PDF/PNG/JPG, the send-off animation.
9. **THE VISION BOARD** - `renderBoard()` (toolbar, cards, side panel, Find Inspiration).
10. **GUIDED TOUR** - the pop-up walkthrough (`TS` is the list of steps).
11. **ROUTER** - `render()`, the last line starts the app.

### Reading the CSS (`styles.css`)

The stylesheet was built in layers and later layers override earlier ones (the last matching rule
wins). Colors and fonts are CSS variables on `:root`.

1. Base layout (original blue theme)
2. Warm beige theme (overrides the colors and fonts above)
3. Letter + board + side panel
4. Title-page envelope
5. Guided tour

## Where to change things

| I want to... | Look here |
| --- | --- |
| Change the questions | `QS` in `script.js` (section 1) |
| Change the colors | the `:root { --ink, --paper, ... }` block in layer 2 of `styles.css` |
| Change card colors or fonts | `PAL` and `FONTS` in `script.js` |
| Add a search site to Find Inspiration | `SITES` in `script.js` |
| Edit the tour text | `TS` in `script.js` (section 10) |

## Notes

- **Fonts** load from Google Fonts, so they need an internet connection.
- **PDF export** loads the jsPDF library from a CDN when you export.
- **AI captions and goal ideas** only work inside Claude. On a normal website the app quietly uses
  its written fallbacks (see the stub at the top of `script.js`).
