import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const { price, calculate } = await import(
  "data:text/javascript," +
    encodeURIComponent(
      stripTypeScriptTypes(readFileSync("src/domain/pricing.ts", "utf8")),
    )
);
const s = { cut: 500, scrap: 2500, sheet: 5000, cap: 1000 };
const p = {
  material: { rate: 4000, id: "1", thickness: 15, active: true },
  band: { rate: 500, id: "2", active: true },
  length: 800,
  width: 500,
  qty: 2,
  cuts: 4,
  origin: "scrap",
  sides: "ABCD",
  supplied: false,
};
for (const [origin, base, extra, unit] of [
  ["client", 0, 0, 3300],
  ["scrap", 1600, 400, 5300],
  ["sheet", 1600, 800, 5700],
])
  test(origin, () => {
    const x = price({ ...p, origin }, s);
    assert.deepEqual(
      [x.area, x.meters, x.base, x.extra, x.cutting, x.tape, x.unit, x.amount],
      [0.4, 2.6, base, extra, 2000, 1300, unit, unit * 2],
    );
  });
test("bordas e fita do cliente", () => {
  for (const [sides, cents] of [
    ["", 0],
    ["A", 400],
    ["D", 250],
    ["AC", 650],
    ["ABD", 1050],
  ])
    assert.equal(price({ ...p, sides }, s).tape, cents);
  assert.equal(price({ ...p, supplied: true }, s).tape, 0);
});
test("desconto e soma", () => {
  assert.equal(calculate([p, p], s, 0).total, 21200);
  assert.equal(calculate([p, p], s, 1000).total, 19080);
  for (const d of [-1, 1001, 1.5]) assert.throws(() => calculate([p], s, d));
  assert.throws(() => calculate([], s, 0));
});
test("validação", () => {
  for (const invalid of [
    { length: 0 },
    { width: -1 },
    { qty: 0 },
    { qty: 1.5 },
    { cuts: -1 },
    { cuts: 0.1 },
    { material: null },
    { band: null },
    { sides: "AA" },
    { band: { ...p.band, active: false } },
    { material: { ...p.material, rate: -1 } },
  ])
    assert.throws(() => price({ ...p, ...invalid }, s));
});
test("meio centavo e histórico", () => {
  const item = {
    ...p,
    material: { ...p.material, rate: 50 },
    length: 100,
    width: 100,
  };
  const q = calculate([item], s, 0);
  item.material.rate = 9000;
  assert.equal(q.lines[0].base, 1);
  assert.equal(q.lines[0].material.rate, 50);
});
