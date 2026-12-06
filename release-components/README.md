# Release Workbench UI

Two MIT-licensed, dependency-free Web Components for release dashboards. Use them in plain HTML or in a frontend that supports custom elements.

| Component | What it does |
| --- | --- |
| `<release-flag>` | Toggle a feature, set a percentage, and preview eligibility for an account ID. |
| `<release-status>` | Display a Live, Paused, or Draft badge with a text label. |

## Try the demo

From this directory, run `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). For a public demo, put the directory contents at the root of a GitHub repository and enable GitHub Pages from that branch.

## Use it in a project

For HTML, copy `components.js`, `components.css`, and `rollout.js` into the same folder and load them like this.

```html
<link rel="stylesheet" href="./components.css">
<script type="module" src="./components.js"></script>

<release-flag id="checkout" flag="checkout-v2" label="New checkout"
              percentage="35" enabled></release-flag>
<release-status state="live"></release-status>
```

For npm projects, run `npm pack` in this directory and install the resulting tarball in your app. Then add these imports to your browser entry point. The separate `/rollout` entry exports the preview helpers for browser or Node.js use.

```js
import "release-workbench-ui";
import "release-workbench-ui/styles.css";
```

```js
const flag = document.querySelector('#checkout');
flag.addEventListener('rollout-change', ({ detail }) => {
  // Connect your settings API or app state here.
  console.log(detail); // { flag: 'checkout-v2', enabled: true, percentage: 35 }
});
```

`enabled` is a boolean HTML attribute. Remove it to disable the flag. Change attributes to synchronize saved settings from your app. `rollout-change` bubbles when a user changes the switch or slider. Override CSS variables such as `--rw-accent` on the element to match your design system.

Eligibility uses a stable bucket per flag and account. Increasing coverage keeps previously included accounts in the rollout. The browser component previews eligibility. Production applications should store flag settings and enforce access on their backend.

## Verify

```sh
npm test
npm pack --dry-run
```
