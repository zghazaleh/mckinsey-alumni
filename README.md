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

Selected profiles use real photographs and organization logos from Wikimedia Commons, with file-level source and license credits in the profile drawer. Unavailable assets retain the abstract fallback. Logos identify organizations and do not imply endorsement. Independent of McKinsey & Company.

## Editorial imagery

The source of truth is `src/editorial-media.json`. It records reviewed portraits by stable alumni ID, shared logos by organization, and a sourcing queue covering every profile. The gallery never publishes automatically discovered candidates. Cards with missing or failed images retain the original abstract treatment.

```bash
pnpm test:media       # validate complete roster, unique IDs and asset credits
pnpm media:discover  # query Wikipedia, Wikidata and Commons for review candidates
pnpm media:download  # cache reviewed raster thumbnails for a self-contained build
pnpm build           # compile the gallery
```

The discovery report in `artifacts/media-candidates.json` is a review queue, not a verified image collection. Check identity, organization, photograph composition, credit, license, personality rights and trademarks before moving a candidate into the reviewed registry. No AI-generated likenesses or unofficial logo substitutions. A logo is not assigned to every political or creative role.

Downloaded assets are embedded from `src/media-cache/*.json` at build time; otherwise the app falls back to Commons image links. The download report records failed assets and the current license metadata. Review attribution, cropping and any share-alike obligations before publication.

The GitHub Actions workflow runs media validation and the production build. Its optional media job produces the candidate report, bundled assets and a build artifact. The old `docs/index.html` standalone page is still the previous version; do not publish it as the updated gallery until regenerated and tested. Earlier versions remain historical snapshots.

Source/metadata-reviewed coverage: 48 portraits and 43 unique organization logos (46 profiles), with 75 of 150 profiles having at least one sourced asset. This is not full rights clearance or visual QA. Remaining profiles require individual research. See the manifest for current counts and explicit rejected matches. The workflow creates a downloadable standalone gallery at `artifacts/gallery.html`; `docs/index.html` has not been replaced.
