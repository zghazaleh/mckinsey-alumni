# The McKinsey Diaspora

An interactive gallery of 150 McKinsey alumni: 91 unicorn founders, heads of government, chief executives, and a few unexpected careers. Cards ride an arc; swipe, drag or scroll to browse, tap the centre card for the profile. A grid view and search are included.

## Run it

```bash
pnpm install
pnpm dev        # local development
pnpm build      # production build in dist/
```

`docs/index.html` is a prebuilt single-file version of the page. Open it directly in a browser, or point GitHub Pages at the `docs/` folder.

## Earlier versions

`versions/` holds two earlier standalone builds of the page. See `versions/README.md`.

## Stack

React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion. The arc carousel is written for this project in `src/App.tsx`.

## Data

`src/people.json` holds the 150 entries.

- Founders, their offices and their years come from McKinsey's 2023 list of alumni-founded unicorns. Valuations are the figures that list reported, mostly from 2021 to 2023, and many have changed since.
- Other entries were checked in December 2026 against Wikipedia biographies and press profiles. Some exit years are estimates, so the page shows only the decade.
- This is a selection, not a census, and a showcase: it does not cover the firm's controversies.

Card artwork is generated. No photographs or company logos are used. Independent of McKinsey & Company.
