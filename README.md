# The McKinsey Diaspora

An interactive gallery of 150 McKinsey alumni: 91 unicorn founders, heads of government, chief executives, and a few unexpected careers. Cards ride an arc; swipe, drag or scroll to browse, tap the centre card for the profile. A grid view and search are included.

## Run it

```bash
cd app
pnpm install
pnpm dev        # local development
pnpm build      # production build in app/dist/
```

`index.html` at the repository root is a prebuilt single-file version of the page, so GitHub Pages works from the root of `main`. `docs/index.html` is the same file, for Pages set to the `/docs` folder. The React source lives in `app/`.

Live: https://zghazaleh.github.io/mckinsey-alumni/

## Earlier versions

`versions/` holds two earlier standalone builds of the page. See `versions/README.md`.

## Stack

React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion. The arc carousel is written for this project in `app/src/App.tsx`.

## Data

`app/src/people.json` holds the 150 entries.

- Founders, their offices and their years come from McKinsey's 2023 list of alumni-founded unicorns. Valuations are the figures that list reported, mostly from 2021 to 2023, and many have changed since.
- Other entries were checked in December 2026 against Wikipedia biographies and press profiles. Some exit years are estimates, so the page shows only the decade.
- This is a selection, not a census, and a showcase: it does not cover the firm's controversies.

The gallery includes 63 sourced portraits and 67 organization logos, with credits and fallback artwork. Logos identify organizations and do not imply endorsement. Independent of McKinsey & Company.

## Editorial imagery

The reviewed registry is in `app/src/editorial-media.json`; cached image assets are bundled in the standalone build. The download report records source and license metadata. Run `cd app && pnpm test:media` to validate the registry. The remaining profiles retain abstract artwork.

## Card interaction update

Native card buttons distinguish click/tap from dragging, with keyboard support. The inset portrait preserves the luminous gradient frame and dedicated identity strip. Browser checks cover desktop and mobile Chromium.
