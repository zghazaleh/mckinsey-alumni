import { readFile } from "node:fs/promises";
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
    if(a.license.startsWith("CC "))assert.match(a.licenseUrl,/^https:\/\/creativecommons\.org\/licenses\//);
  }
});
test("report coverage without equating candidate records with approved media",()=>{
  const portraits=people.filter(p=>media.portraits[p.id]).length;
  const logos=people.filter(p=>media.logos[p.org]).length;
  console.log(JSON.stringify({profiles:people.length,portraits,logos,uniqueLogos:Object.keys(media.logos).length,unassignedLogos:media.roster.filter(r=>r.logoStatus==="not-assigned").length}));
  assert.ok(portraits>0&&logos>0);
});
