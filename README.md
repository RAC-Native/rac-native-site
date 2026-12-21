# RAC Native website (draft, local only)

Static site for the whole RAC Native project. No build step, no framework.

Preview: `./serve.sh` then open http://localhost:8080

- `index.html` page content
- `css/site.css` styles and colours (palette at the top)
- `js/scene.js` the 3D star system (three.js, vendored in `js/`); camera stops follow `data-stop` on each section
- `js/page.js` loads screenshots into the striped placeholders
- `img/` put screenshots here: `rac1.jpg`, `rac2.jpg`, `rac3.jpg`, `deadlocked.jpg`, `daino-arena.jpg` (16:9). Only our own captures, no extracted game assets.

The site's own code is MIT ([LICENSE](LICENSE)), RAC-Native contributors ([CREDITS.md](CREDITS.md)).
Fonts: Chakra Petch and Hanken Grotesk (SIL OFL, in `fonts/`). three.js: MIT (`js/three-LICENSE.txt`).
