<p align="center">
  <a href="https://www.smash-ranker.app">
    <img src="docs/readme/logo.svg" width="96" alt="Smash Ranker logo" />
  </a>
</p>

<h1 align="center">Smash Ranker</h1>

<p align="center">
  <b>Tournament graphics for Super Smash Bros., made in your browser.</b><br />
  Paste a bracket link, pick a template, export.
</p>

<p align="center">
  <a href="https://www.smash-ranker.app"><b>Open the app</b></a>
  ·
  <a href="#templates">Templates</a>
  ·
  <a href="#the-tools">Tools</a>
  ·
  <a href="#browser-extension">Extension</a>
  ·
  <a href="#run-it-locally">Run it locally</a>
  ·
  <a href=".github/CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/rmatsuda21/smash-ranker?color=ec4089" alt="MIT license" /></a>
  <a href="https://github.com/rmatsuda21/smash-ranker/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/rmatsuda21/smash-ranker/ci.yml?label=ci" alt="CI status" /></a>
  <a href="https://www.smash-ranker.app"><img src="https://img.shields.io/website?url=https%3A%2F%2Fwww.smash-ranker.app&label=smash-ranker.app" alt="Website status" /></a>
  <a href="https://github.com/rmatsuda21/smash-ranker/stargazers"><img src="https://img.shields.io/github/stars/rmatsuda21/smash-ranker?style=flat&color=ec4089" alt="GitHub stars" /></a>
</p>

<!--
  Hero. The GIF below is committed and plays inline everywhere.
  For a sharper hero, drag docs/readme/demo.webm into a GitHub issue or the
  web editor, and replace the <img> with the https://github.com/user-attachments/...
  URL it gives you on a line of its own: GitHub then shows a real video player.
-->
<p align="center">
  <a href="https://www.smash-ranker.app/ranker">
    <img src="docs/readme/demo.gif" width="100%" alt="Switching between Top 8 templates in the Smash Ranker editor" />
  </a>
</p>

Smash Ranker turns a tournament link into graphics you can post: Top 8 results, player recaps, bracket predictions, video thumbnails and tier lists. It reads [start.gg](https://start.gg), [Challonge](https://challonge.com), [Tonamel](https://tonamel.com) and [Hivee](https://hivee.jp), covers Ultimate, Melee and Rivals of Aether II, and runs in English and Japanese. It is free and has no ads.

## Templates

Sixteen Top 8 templates with more than thirty variants, for singles, doubles and crews. Every color, font, text and image can be changed, and a design you like can be saved as your own template.

<table>
  <tr>
    <td><img src="src/assets/previews/kagaribi.webp" alt="Kagaribi template" /></td>
    <td><img src="src/assets/previews/tape.webp" alt="Tape template" /></td>
    <td><img src="src/assets/previews/comic-book.webp" alt="Comic Book template" /></td>
  </tr>
  <tr>
    <td><img src="src/assets/previews/neon-sign.webp" alt="Neon Sign template" /></td>
    <td><img src="src/assets/previews/riso.webp" alt="Riso template" /></td>
    <td><img src="src/assets/previews/colour-bars.webp" alt="Color Bars template" /></td>
  </tr>
  <tr>
    <td><img src="src/assets/previews/high-score.webp" alt="High Score template" /></td>
    <td><img src="src/assets/previews/sleeve.webp" alt="Sleeve template" /></td>
    <td><img src="src/assets/previews/duet.webp" alt="Duet template, for doubles" /></td>
  </tr>
</table>

<p align="center"><sub>Kagaribi · Tape · Comic Book · Neon Sign · Riso · Color Bars · High Score · Sleeve · Duet</sub></p>

## The tools

### Top 8 graphics

Paste a tournament link and the placements, characters, flags and tournament details are filled in. Then edit anything: players, costumes, colors, gradients, fonts (the whole Fontsource catalog, or your own), text, backgrounds. Export a PNG, or a looping video or GIF from an animated template.

<img src="docs/readme/ranker-templates.webp" width="100%" alt="The Top 8 editor with the template picker open" />

### Video thumbnails

"Player A vs Player B" thumbnails for match videos. Load an event and every set is filled in with names, characters and the round; save them one at a time or all together as a zip.

<img src="docs/readme/thumbnail.webp" width="100%" alt="The thumbnail maker with an event's sets loaded" />

### Tournament recap

One player's run through a bracket: placement, record, seed against result and every set with characters and scores, drawn as a path through winners and losers.

<img src="docs/readme/results.webp" width="100%" alt="A player's tournament recap" />

### Predictions

Drag entrants into the order you think they will finish, share the graphic, and send friends an invite link to make their own.

<img src="docs/readme/predict-graphic.webp" width="100%" alt="A finished prediction graphic" />

### Tier lists

Drag-and-drop tier lists for the full rosters of Ultimate, Melee and Rivals 2, with three layouts, stock icons or full art, and your own colors and fonts.

<img src="docs/readme/tier-list.webp" width="100%" alt="The tier list maker" />

### Tournament pages

Every start.gg and Hivee tournament has a page: podium, standings, the bracket drawn out, the biggest upsets, and one-click links into each tool.

<img src="docs/readme/tournament.webp" width="100%" alt="A tournament page with its podium, top 8 and upsets" />

## Where it reads from

|                  | start.gg | Hivee | Challonge | Tonamel |
| ---------------- | :------: | :---: | :-------: | :-----: |
| Top 8 graphics   |    ✓     |   ✓   |     ✓     |    ✓    |
| Predictions      |    ✓     |   ✓   |     ✓     |    ✓    |
| Tournament recap |    ✓     |   ✓   |           |         |
| Video thumbnails |    ✓     |   ✓   |           |         |
| Tournament pages |    ✓     |   ✓   |           |         |

The Top 8 editor needs no account. The other tools ask you to log in with start.gg, which also puts your own recent tournaments one click away and gives you a profile page with your results and stats.

## Browser extension

A small extension for Chrome, Edge, Brave, Firefox and friends adds a button to tournament pages on start.gg, Hivee, Challonge and Tonamel that opens the same event in Smash Ranker. It lives in [`extension/`](extension/README.md).

<img src="extension/store/en/promo-marquee-1400x560.png" width="100%" alt="The Smash Ranker browser extension" />

## Run it locally

You need [Bun](https://bun.sh) and Node.js 22.

```bash
git clone https://github.com/rmatsuda21/smash-ranker.git
cd smash-ranker
bun install
cp .env.example .env.local
bun dev
```

Put a free [start.gg API token](https://start.gg/admin/profile/developer) in `.env.local` as `VITE_START_GG_TOKEN`, then open <http://localhost:5173>. [`.env.example`](.env.example) describes every other variable; all of them are optional.

Built with React 19, TypeScript, Vite, [Konva](https://konvajs.org), Zustand, urql and Lingui, and deployed on Vercel. [`CLAUDE.md`](CLAUDE.md) is the full architecture reference.

## Contributing

Bug reports, template ideas and translations are welcome: [open an issue](https://github.com/rmatsuda21/smash-ranker/issues), or read [`CONTRIBUTING.md`](.github/CONTRIBUTING.md) before sending a pull request.

## Privacy

Your designs, images and fonts stay in your browser. Anonymous usage events and error reports are collected to find bugs and see what gets used; they are not sold or used for advertising. The site's [terms](https://www.smash-ranker.app/tos) say what is stored.

## License

[MIT](LICENSE). Smash Ranker is a fan project and is not affiliated with Nintendo, start.gg, Challonge, Tonamel or Hivee; character art belongs to its owners.
