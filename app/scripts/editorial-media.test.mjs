import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
const people=JSON.parse(await readFile("src/people.json","utf8"));
const media=JSON.parse(await readFile("src/editorial-media.json","utf8"));
test("every profile is represented in the sourcing queue exactly once",()=>{
  assert.equal(media.roster.length,people.length);
  assert.equal(new Set(media.roster.map(p=>p.id)).size,people.length);
  for(const p of people){
    const row=media.roster.find(r=>r.id===p.id);
    assert.equal(row?.name,p.n);
    assert.equal(row?.organization,p.org);
    assert.equal(row?.portraitStatus,media.portraits[p.id]?"source-reviewed":"pending");
    assert.equal(row?.logoStatus,media.logos[p.org]?"source-reviewed":row.logoQuery?"pending":"not-assigned");
  }
});
test("approved assets have source filenames, credits and reuse metadata",()=>{
  const ids=new Set(people.map(p=>String(p.id)));
  const orgs=new Set(people.map(p=>p.org));
  for(const [key,a] of Object.entries(media.portraits))assert.ok(ids.has(key)&&a.file&&a.credit&&a.license&&a.reviewed);
  for(const [key,a] of Object.entries(media.logos))assert.ok(orgs.has(key)&&a.file&&a.credit&&a.license&&a.reviewed);
  for(const a of [...Object.values(media.portraits),...Object.values(media.logos)]){
    assert.match(a.file,/\.(jpg|jpeg|png|svg|webp)$/i);
    assert.ok(!/[\\/]/.test(a.file));
    assert.equal(new URL(a.source).protocol, "https:");
    assert.equal(new URL(a.rightsSource).protocol, "https:");
    assert.ok(a.identity && a.identityEvidence && a.reuseBasis && !a.restrictions?.includes("insignia"));
    if (a.provider === "Wikimedia Commons") assert.match(a.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    else if (a.provider === "Flickr") assert.match(a.source, /^https:\/\/www\.flickr\.com\/photos\//);
    else {
      assert.equal(a.provider, "Official media kit");
      assert.ok(a.licenseUrl && a.uncropped);
    }
    if(a.license.startsWith("CC "))assert.match(a.licenseUrl,/^https:\/\/creativecommons\.org\/licenses\//);
  }
});
test("report coverage without equating candidate records with approved media",()=>{
  const portraits=people.filter(p=>media.portraits[p.id]).length;
  const logos=people.filter(p=>media.logos[p.org]).length;
  console.log(JSON.stringify({profiles:people.length,portraits,logos,uniqueLogos:Object.keys(media.logos).length,unassignedLogos:media.roster.filter(r=>r.logoStatus==="not-assigned").length}));
  assert.ok(portraits>0&&logos>0);
});

test("the standalone build can only bundle individually reviewed assets", async () => {
  const assets = [...Object.values(media.portraits), ...Object.values(media.logos)];
  const expectedFiles = new Set(assets.map((asset) => asset.file.replaceAll(" ", "_") + ".json"));
  const cachedFiles = await readdir("src/media-cache");
  assert.deepEqual(new Set(cachedFiles), expectedFiles);
  const report = JSON.parse(await readFile("media-download-report.json", "utf8"));
  const checksums = new Map(report.map((entry) => [entry.file, entry.sha256]));
  for (const asset of assets) {
    const file = asset.file.replaceAll(" ", "_") + ".json";
    const { data } = JSON.parse(await readFile("src/media-cache/" + file, "utf8"));
    assert.match(data, /^data:image\/(?:png|jpeg|webp|gif);base64,/);
    const body = Buffer.from(data.split(",", 2)[1], "base64");
    assert.equal(createHash("sha256").update(body).digest("hex"), checksums.get(asset.file));
  }
});
