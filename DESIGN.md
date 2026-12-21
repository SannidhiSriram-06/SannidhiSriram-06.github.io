# DESIGN.md: Sannidhi's portfolio

Read this before changing anything visual. It records what the site is, why it looks the way it does, what the owner likes and dislikes, and the hard constraints. Last updated 2026-12-19 (full redesign from his Claude Design canvas, https://claude.ai/code/artifact/d927a5c8-90d8-4e63-96a8-8292f14e6a98).

Live site: https://sannidhisriram-06.github.io/ (this URL is printed on his CV, so hosting must never move).
Run locally: `npx serve -l 4173 .` then open http://localhost:4173/ (`.claude/launch.json` has the same command).

## 1. What this site is

A one-page portfolio for **Sannidhi Durga Pavan Sriram**, a final-year B.Tech CSE student at Lovely Professional University (graduating 2027), based in Hyderabad, looking for **cloud, DevOps and SRE internships and entry-level roles**. Readers are recruiters and engineers. It must look professional, polite and calm, and feel crafted.

Hard facts about how it is built:

- **Static site on GitHub Pages**, plain HTML, one stylesheet, plain JavaScript. No framework and no build step. Do not add one.
- **Free tier only.** No cloud bills, ever. The one backend is a free Cloudflare Worker.
- Fonts and everything else are self-hosted under `assets/`. No CDNs.
- Three pages: `index.html` (chooser at `/`), `cloud/index.html` (the cloud, DevOps and SRE portfolio, `/cloud/`) and `PM/index.html` (product management, `/PM/`, capital letters: GitHub Pages paths are case sensitive, `404.html` forwards `/pm`), plus `card.html` and `404.html`. They share `style.css` and `script.js` through root-relative paths.

## 2. Voice and content rules

- **Honest over impressive.** Every project has a "Limits" paragraph saying where it falls short. A claim goes on the page only if the repo's code or evidence supports it. Do not remove or soften Limits.
- **Polite, calm and professional everywhere**, including the diagrams, error messages and the AI's answers. Keep the facts and the limits, but phrase limits as next steps ("a production setup would...", "the next step is...") rather than verdicts ("wrong", "not a pattern to copy", "not a working X"). Avoid absolutes ("never", "always"), smugness ("obviously") and defensive framing ("not hidden").
- First person, short plain sentences, no marketing words.
- Education wording he chose: "10th Grade (CBSE Board), Oxford Grammar High School" (not "SSC").
- Link preview text (meta description, `og:`/`twitter:` tags, and the baked-in text of `assets/og-card.png`) is: "AWS and Azure projects and six cloud certifications. Open to internships and entry-level roles." If it changes, re-render the card (1200x630, white, lime left bar, Inter Tight name, Cascadia role and URL) and bump the `?v=` on the image URLs, because chat apps cache previews.
- Facts that must stay in sync when copy changes: `cloud/index.html`, `PM/index.html`, `llms.txt`, and `assets/knowledge.json` (rebuild with `node scripts/build-knowledge.mjs`; the nightly Action also does it).

## 3. Visual direction

Soft grey page with white rounded cards and a **cherry** accent in light; black with a **blue** accent in dark. Calm, Apple-like, with original pixel art. Tokens are at the top of `style.css`.

| Token | Light | Dark |
| --- | --- | --- |
| `--bg` / `--surface` / `--surface2` | `#f3f3f2` / `#ffffff` / `#e8e8e7` | `#000000` / `#0e0e0f` / `#1a1a1c` |
| `--ink` / `--muted` | `#141414` / `#5f5f5e` | `#f5f5f7` / `#a1a1a6` |
| `--accent` | `#c8102e` | `#2d9cff` |

- One accent hue per theme. No gradients as decoration, no glows.
- Type: Newsreader 500 for H1, H2 and the big numbers (self-hosted, OFL licence in `assets/fonts/`); the system sans (Inter Tight as fallback) for text; JetBrains Mono for the small numbers and the page index.
- Radius: 18px cards, 14px buttons and fields, 10px chips. Tap targets at least 44px. Focus always visible (3px `--focus`).
- Pixel art is inline SVG with classes (`.qk`, `.qw`, ...) coloured by the theme tokens. Its blinking stops with reduced motion.

## 4. Page structure

**`/`** is a chooser: name, portrait, and two cards (cloud, product management) each with a download button. Old `/#p3`-style links are forwarded to `/cloud/#p3` by `js/root.js`. **`/PM/`** has the same layout as the cloud page with its own content: hero "Product management.", a numbers card (8 interviews, 6 user stories, 16 of 20), three projects (Signal to Story, Perimeter as team lead, PitchPulse) each with Limits, the Infosys role from the product side, three certifications and the PM resume in Contact. No diagrams. Its link preview has no image (the card image says cloud); making one is open. The rest of this section describes the cloud page.

Header (name, five links, theme button), then: **hero** (name as eyebrow, "Cloud, DevOps and SRE." headline, one paragraph, status, CV and contact buttons, portrait card), **overview** (rack pixel art and a numbers card with the tools line), **Projects** (rows in one card; first four shown, "Show all 10"; all closed until clicked, one open at a time; each open row has the text, Limits box, stack, links and diagram button), **Experience** beside **Certifications** (the five defects and the certificate sit in a closed `<details>`), **Education** beside **Contact** (link list and form), footer. A small fixed text index sits on the right above 82.5rem.

On phones the header keeps only Contact and the theme button, columns stack, and project meta and the small art tiles are hidden.

### Removed in the redesign (his choice, 2026-12-19; do not bring back unasked)

Terminal and its AI `ask`, page rail with section names, sticky section bars, certificate ring, scroll story, globe, cloud QR, UI sounds, glass buttons, lime highlight, GitHub activity section. They are in git history. `worker/`, `assets/knowledge.json` and the nightly job are still in the repo but the page no longer uses them.

## 5. Behaviour

- `script.js` (classic script): theme, contact form, project rows, "Show all", deep links `#p1` to `#p10`. Without JavaScript every project is open and listed.
- `js/diagrams.js`: one diagram per project, opened in a `<dialog>`; dotted arrows mean planned. Every claim must come from the project write-ups.
- The contact form posts to the screening Worker (`worker-contact/`), which checks origin, rate, email and moderation before forwarding to Formspree.
- Motion (entrance, scroll reveal, pixel blinking, row transitions) runs only under `prefers-reduced-motion: no-preference`.

## 6. Breakpoints

**47.5rem** phone layout (nav, project rows, art tiles), **53.75rem** columns stack, **82.5rem** page index appears. Always check 360, 390 and 1280 wide.

## 7. Hard technical constraints

- **CSP** (a `<meta>` tag in `index.html`): `script-src 'self'` plus one `sha256` hash for the tiny inline theme script in `<head>`. **Do not edit that inline script's text**, or the hash breaks and the theme flash returns. `style-src 'self'` means **no `style="..."` attributes and no `setAttribute('style')`**; setting `el.style.x` in JS is fine. `connect-src` and `form-action` allow `*.workers.dev` only. `frame-src 'none'`.
- No third-party requests at runtime besides the two Workers.
- Accessibility is tested, not hoped for: `npx playwright test` runs axe in light, dark and at 360px wide, checks for console errors and sideways scroll.
- `prefers-reduced-motion` must be respected by every animation.
- Keyboard and screen-reader paths must exist for anything pointer-driven (project rows are buttons; diagrams have focusable nodes).
- The design checker (`impeccable detect`) is run by a hook. It enforces the 11px minimum, padding, no coloured glows and no bounce easing.

## 8. Working agreements with the owner

- Explain things in plain language; he is happy to say when something is unclear.
- He often asks for options and then wants them built "in one shot"; confirm what was built and what was not verified.
- **Do not commit or push unless asked.** When pushing, `main` is the branch; the nightly Action commits `assets/knowledge.json` to `main` at 03:17 UTC, so a push can need `git pull --rebase` (regenerate that file if it conflicts).
- Do not add attribution lines to commit messages.
- `.env` must never be committed or printed. Deploy the Worker with `./worker/deploy.sh`.
- Verify visually before saying done: headless Chromium screenshots at 360, 390, 1280 (light and dark), the real flows, and the Playwright suite.

## 9. File map

| Path | What |
| --- | --- |
| `index.html`, `cloud/index.html`, `PM/index.html`, `style.css`, `script.js` | the pages, all styles, core behaviour |
| `js/diagrams.js` | architecture diagrams |
| `assets/` | `media/`, `fonts/`, `icons/`, `og-card.png`, `sannidhi-sriram.vcf`, `qr-card.svg`, old static `diagrams/` (fallback), `knowledge.json` and `replay.json` (unused by the page) |
| `worker/` | Cloudflare Worker for `ask` (unused by the page) |
| `worker-contact/` | Python Worker that screens contact-form messages; refresh the list with `python3 scripts/update_disposable.py` |
| `scripts/`, `.github/workflows/`, `tests/`, `llms.txt`, `robots.txt`, `sitemap.xml` | build helpers, CI, checks, crawler files (keep in sync with the copy) |

## 10. Known gaps (not verified)

- Not tried on a real phone or in iOS Safari (the 100dvh diagram dialog is untested there; the scroll reveal only runs in browsers with `animation-timeline`).
- The CI workflows have only been seen running for the nightly job; the "Checks" workflow result on GitHub has not been reviewed.
- `assets/og-card.png` still uses the old lime look, and only the cloud page uses it; `/` and `/PM/` have no preview image.
- PitchPulse has no live app link on the PM page (I could not find the address); add it if it is still running.
- The CV addresses printed on his PDFs point at `/`, which is now the chooser.
- The CVs are separate PDFs: `assets/media/Sannidhi_Sriram_CV.pdf` (cloud, DevOps and SRE, the hero button) and `assets/media/Sannidhi_Sriram_PM_Resume.pdf` (product management, linked in Contact). Replaced 2026-12-21 with his new versions. The Infosys team had 9 members (confirmed by him 2026-12-21).
