# Orbital Relay

A three-sector arcade game for the browser. Pilot a courier across three orbital lanes, collect every signal, then reach the extraction gate on the middle lane. Each collision costs a shield. Finish all three sectors before your shields run out. Each remaining shield earns a 150-point completion bonus.

## Play

Run `npx --yes serve .` from this directory, or serve it with any static server. For example, `python3 -m http.server 8000` serves it at [localhost:8000](http://localhost:8000).

| Action | Keyboard |
| --- | --- |
| Move inward | ↑ or W |
| Move outward | ↓ or S |
| Reverse orbit | Space |
| Pause or resume | P or Esc |

The on-screen buttons work with mouse or touch. Sound is opt-in, and the game stores your best score in the current browser.

## Code

- `engine.mjs` handles orbital motion, wrapped-angle collisions, shield recovery time, and sector transitions.
- `game.mjs` draws the radar with Canvas 2D, manages input, and generates audio with the Web Audio API.
- `index.html` and `style.css` provide the responsive flight console.

Run `node --test` to verify the game rules. To publish the demo, place these files in a GitHub repository and enable GitHub Pages for that branch. There is no build step or dependency to install for hosting.

MIT licensed.
