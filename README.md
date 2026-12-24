# RAC Native website

The page of the RAC Native project: https://rac-native.github.io/

A static site: no build step, no framework, no cookies, no analytics. GitHub Pages serves the `main` branch as it is.

Preview: `./serve.sh`, then http://localhost:8080. Add `?released=1` or `?released=0` to see the page after or before
the release (this works on localhost only).

## Release day

`js/config.js` holds one switch, `window.RAC_RELEASED`. While it is `false`, the launcher and Up Your Arsenal say
"coming soon" and have no links. To turn it on:

1. Publish everything first: rac3-native-game with its release, rac-native-launcher with a release and `install.sh` on
   `main`, and the new releases of rac1-native-game and rac2-native-game.
2. Run `tools/check-links.py --released`: it opens every link as a logged-out visitor. It must report no failure.
3. Set `RAC_RELEASED = true` and push to `main`.

In `index.html`, `data-when="soon"` marks what shows before the release and `data-when="released"` what shows after it;
`data-href` is a link that becomes real only after the release.

## Files

- `index.html`: the content. The versions of the games are written here.
- `css/site.css`: styles and colours (palette at the top).
- `js/scene.js`: the 3D star system (three.js, vendored in `js/`).
- `js/page.js`: the release switch, the top bar, the copy button.
- `rac-native-site/`: sends visitors of the first address (until 2026-12-23) to the current one.
- `img/`: screenshots of the ports, in two widths, and `preview.jpg` for link previews. Screenshots only: never files
  extracted from a game.

## How we use AI

RAC Native is a fan project led by people and built with heavy use of AI coding tools, mainly Claude. AI writes much of the code. We decide what to build, set the direction and playtest the games. The code is public, so you can judge it for yourself.

## Licence

The site's code is under the [MIT licence](LICENSE) (RAC-Native contributors, see [CREDITS.md](CREDITS.md)). It does not cover the screenshots: the games they show belong to
their owners. Fonts: Chakra Petch and Hanken Grotesk (SIL OFL, `fonts/`). three.js: MIT (`js/three-LICENSE.txt`).

*Ratchet & Clank* is a trademark of Sony Interactive Entertainment. This project is not affiliated with, authorised or
endorsed by Sony Interactive Entertainment or Insomniac Games.
