# Alumni

An independent directory of former McKinsey employees working across entrepreneurship, business, government, academia, culture and social impact. Browse the arc or grid, search the full roster, and open a profile to see evidence and image credits.

[Open the public gallery](https://zghazaleh.github.io/mckinsey-alumni/)

## Build and publish

```bash
cd app
pnpm install --frozen-lockfile
pnpm test:editorial
pnpm build
node scripts/standalone.mjs
cp artifacts/gallery.html ../index.html
cp artifacts/gallery.html ../docs/index.html
```

GitHub Pages serves the standalone file from the root of `main`. The identical copy under `docs/` supports Pages deployments from that directory. The two earlier builds remain in [versions](versions/README.md).

To run the browser checks against the standalone file, serve `app/artifacts` on port 4173 and run `node scripts/browser-test.mjs` from `app/`. Set `PLAYWRIGHT_ROOT` to the absolute path of a package directory with Playwright installed. Set `GALLERY_URL` to check a deployed gallery.

## Editorial records

- [Published profiles](app/src/people.json) store links for McKinsey employment, the featured role, location, and each historical company figure. The verification date records the review of the evidence. A dated appointment can remain useful after the person leaves the role.
- [Baseline audit](app/editorial-audit.json) covers all 150 profiles at commit `d040530`. It records the publication outcome, evidence, and material corrections. The earlier copy remains available in Git history.
- Location refers to the featured employer, project or jurisdiction. Founder locations from the 2023 cohort describe the headquarters reported in that source. McKinsey office locations and employment periods are separate. Unknown locations, dates and job titles are omitted.
- The unicorn deck includes founding roles with a documented historical billion-dollar milestone or inclusion in a named historical cohort. The source determines whether a figure is an estimate, acquisition price, stake purchase, or public-listing value. Values belong to the dated event and are not updated market prices.
- [Image registry](app/src/editorial-media.json) links to each approved file, credits its creator, and records the reuse terms and identity or organization. The acquisition report records cache checksums. Cards use initials or text until approved artwork is available. Logos identify organizations. No endorsement is implied.

The gallery includes images from Wikimedia Commons, original Creative Commons photo pages, and official press kits. Press-kit assets carry their original editorial-use conditions and are displayed without cropping. The registry records the source of those permissions.

Run `pnpm media:discover` from `app/` to collect new Wikimedia leads for manual review. `pnpm media:download` checks the local cache and can retrieve approved Commons entries. For event photos and press assets, use the exact original item and its documented terms when refreshing the local copy.
