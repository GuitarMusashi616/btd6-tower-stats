import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { stats, id, wave } from "./math.js";
import data from "./public/data.json" with { type: "json" };
import maps from "./public/maps.json" with { type: "json" };
const row = (key) => data.rows.find((t) => id(t) === key);
test("all legal standard builds are unique and priced", () => {
  const names = new Set(data.rows.map((t) => t.n));
  assert.equal(names.size, 27);
  assert.equal(new Set(data.rows.map(id)).size, 27 * 64);
  for (const n of names) {
    assert.equal(data.rows.filter((t) => t.n === n).length, 64);
    assert(existsSync("public/img/" + n + ".webp"));
  }
  for (const t of data.rows) {
    assert(t.cost >= row(t.n + "000").cost);
    assert(t.p.split("").filter(Number).length <= 2);
    assert(t.p.split("").filter((x) => x > 2).length <= 1);
    const { max, avg } = stats(t);
    assert(Number.isFinite(max) && max >= avg && avg >= 0);
  }
});
test("crosspaths, target restrictions and income", () => {
  const ninja = row("NinjaMonkey402");
  assert.equal(stats(ninja).style, "Seeking");
  assert(stats(ninja, { target: "Camo" }).avg > 0);
  assert.equal(stats(row("DartMonkey000"), { target: "Lead" }).avg, 0);
  assert(stats(row("BombShooter420"), { target: "Lead" }).avg > 0);
  assert(
    stats(row("DartMonkey024"), { bend: 0 }).avg >
      stats(row("DartMonkey024"), { bend: 2 }).avg,
  );
  assert.equal(row("BananaFarm320").income, 400);
  assert.equal(
    stats(row("BananaFarm320")).roi,
    row("BananaFarm320").cost / 400,
  );
});
test("map assets and round pressure", () => {
  for (const [n, lengths] of Object.entries(maps)) {
    if (n === "BaseEditorMap") continue;
    assert(existsSync("public/img/" + n + ".webp"), n);
    assert(lengths.length && lengths.every((x) => x > 0), n);
  }
  assert.equal(maps.DarkCastle.length, 4);
  assert.equal(wave(data, 1, 100).total, 20);
  assert(wave(data, 59, 100).needs.includes("Camo Lead"));
  assert.equal(wave(data, 63, 0).total, 14413);
  for (let r = 1; r <= 140; r++) {
    const w = wave(data, r, 300);
    assert(w.peak >= Math.max(...w.bins) && w.peak <= w.total);
    assert.equal(
      w.bins.reduce((a, b) => a + b),
      w.total,
    );
  }
});
test("builder receipts, attack contributions and tier artwork", () => {
  let count = 0;
  for (const t of data.rows) {
    assert.equal(
      t.cost,
      t.u.reduce((total, u) => total + data.costs[u], row(t.n + "000").cost),
      id(t),
    );
    if (t.p.replaceAll("0", "").length === 1) {
      count++;
      assert(existsSync("public/img/" + id(t) + ".webp"), id(t));
    }
    const { attacks, max, avg } = stats(t);
    assert.equal(
      attacks.reduce((s, a) => s + a.peak, 0),
      max,
    );
    assert.equal(
      attacks.reduce((s, a) => s + a.average, 0),
      avg,
    );
  }
  assert.equal(count, 405);
  const ninja = stats(row("NinjaMonkey402"));
  assert.equal(ninja.max, ninja.avg);
  assert.equal(ninja.max, (60 / 26) * 5 * 4 + (60 / 163) * 6);
  assert(stats(ninja, { density: 1 }).avg < ninja.avg);
});
