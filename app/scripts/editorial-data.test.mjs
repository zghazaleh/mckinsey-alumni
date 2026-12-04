import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const people = await readJson("src/people.json");
const audit = await readJson("editorial-audit.json");
const datePattern = /^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/;
const date = (value) => assert.match(value, datePattern);
const normalize = (name) => name.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");

function checkSources(sources, label) {
  assert.ok(sources.length > 0, `Missing evidence for ${label}`);
  for (const source of sources) {
    assert.ok(source.label.length > 3, `Missing source label for ${label}`);
    const url = new URL(source.url);
    assert.equal(url.protocol, "https:");
    assert.equal(url.username + url.password, "");
  }
}

test("published profiles have unique identities and claim-level evidence", () => {
  assert.equal(new Set(people.map((person) => person.id)).size, people.length);
  assert.equal(new Set(people.map((person) => normalize(person.n))).size, people.length);
  for (const person of people) {
    const { n, affiliation, role, verification, geography, milestones } = person;
    assert.equal(verification.status, "verified");
    date(verification.date);
    checkSources(affiliation.sources, n + " affiliation");
    checkSources(role.sources, n + " role");
    assert.ok(role.title);
    assert.ok(["documented", "as-reported", "historical", "founding"].includes(role.status));
    if (role.status === "as-reported") date(role.asOf);
    if (role.end) assert.ok(role.start && role.start <= role.end);
    for (const period of affiliation.periods ?? []) {
      assert.ok(period.start >= 1926 && period.end >= period.start && period.end <= Number(verification.date.slice(0, 4)), n);
    }
    if (geography) {
      checkSources(geography.sources, n + " geography");
      assert.match(geography.code, /^[A-Z]{2}$/);
      assert.ok(geography.basis && geography.country, n);
    }
    if (person.uni) assert.equal(role.status, "founding", n);
    for (const milestone of milestones ?? []) {
      checkSources(milestone.sources, n + " milestone");
      date(milestone.date);
      assert.ok(milestone.currency && milestone.company && milestone.kind && milestone.figure);
      assert.ok(milestone.amount > 0 || (milestone.amountMin > 0 && milestone.amountMax >= milestone.amountMin));
    }
  }
});

test("the baseline audit covers every one of the original profile IDs", () => {
  assert.equal(audit.records.length, 150);
  const published = new Set(people.map((profile) => profile.id));
  assert.deepEqual(audit.records.map((record) => record.id), Array.from({ length: 150 }, (_, i) => i));
  for (const record of audit.records) {
    assert.ok(record.notes.length > 0);
    assert.equal(record.disposition === "published", published.has(record.id), record.name);
    if (published.has(record.id)) assert.ok(record.sources.length > 0);
  }
});

test("founding investors and parent-company valuations stay out of the founder deck", () => {
  for (const id of [85, 125, 141, 146]) assert.equal(people.find((person) => person.id === id)?.uni, false);
  assert.equal(people.find((person) => person.id === 85)?.milestones, undefined);
  assert.equal(people.find((person) => person.id === 77)?.milestones[0].amount, 4_175_000_000);
});
