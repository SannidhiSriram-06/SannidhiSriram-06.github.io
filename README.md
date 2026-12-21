# Sannidhi Durga Pavan Sriram: portfolio

Source for <https://sannidhisriram-06.github.io/>: a small chooser at `/`, the cloud, DevOps and SRE portfolio at `/cloud/` and the product management portfolio at `/PM/`.

It is plain HTML, one stylesheet and plain JavaScript modules. There is no build step and no framework; GitHub Pages serves the files as they are.

## What is on it

- Ten projects, each with a short description and a limits paragraph, checked against the code in its repository.
- Experience, certifications (with verification links), education and a contact form.
- Interactive architecture diagrams for all ten projects (`js/diagrams.js`): click a box for what it does and where it falls short, trace a flow, or stop an instance in the self-healing diagram.
- Original pixel art drawn as inline SVG, a four-project preview with "Show all 10", and light and dark themes.

## Run it locally

```bash
npx serve -l 4173 .
```

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | the chooser at `/` |
| `cloud/index.html`, `PM/index.html` | the two portfolios |
| `style.css` | light and dark themes, layout, self-hosted font faces |
| `script.js` | theme toggle, projects list, contact form |
| `js/diagrams.js` | the architecture diagrams (cloud page) |
| `js/root.js`, `js/not-found.js` | send old `/#hash` links to `/cloud/` and `/pm` to `/PM/` |
| `worker/` | the Cloudflare Worker that holds the Groq key for `ask` (not used by the page at present) |
| `scripts/` | Node scripts: the nightly knowledge-base build and the one-off replay builder |
| `.github/workflows/` | nightly data refresh, Lighthouse and axe checks |
| `assets/fonts/` | self-hosted Newsreader, Inter Tight and JetBrains Mono |
| `assets/diagrams/` | the original static Archify diagrams (kept as the no-`<dialog>` fallback) |
| `llms.txt` | plain-text summary for language-model crawlers |

## The `ask` Worker (one-time setup)

The terminal that called this Worker was removed in the redesign; the code is kept in case it returns.

GitHub Pages is static, so the Groq key lives in a free Cloudflare Worker instead of the site.

1. Put your key in `.env` (`GROQ_API_KEY=...`). The file is gitignored.
2. `npx wrangler login` once and approve in the browser (free Cloudflare account).
3. `./worker/deploy.sh` deploys the Worker and uploads the key as a secret.
4. Note the printed `https://portfolio-ask.<you>.workers.dev` URL.

The Worker only answers requests from the site's origin and `localhost`, and caps question length and request rate.

## Nightly data

`.github/workflows/nightly.yml` runs `scripts/build-knowledge.mjs`, which rebuilds `assets/knowledge.json` (the text `ask` searches) from the READMEs and the page, and commits it if it changed. Run it by hand from the Actions tab (workflow_dispatch).

## Checks

`npm install && npx playwright install chromium && npx playwright test` runs axe in both themes, checks for console errors and takes screenshots. CI also runs Lighthouse (`lighthouserc.json`).

## Content rule

Project descriptions stay within what each repository's code or evidence supports, and known limitations are listed under "Limits".
