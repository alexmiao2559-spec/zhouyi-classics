import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const data = JSON.parse(await readFile(new URL("../app/data/lingqi-cases.json", import.meta.url), "utf8"));

test("《灵棋经》124卦与纯阴鏝卦完整覆盖125种棋位", () => {
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.cases.length, 125);
  assert.deepEqual(data.cases.slice(0, 124).map((entry) => entry.number), Array.from({ length: 124 }, (_, index) => index + 1));

  const expectedKeys = [];
  for (let upper = 0; upper <= 4; upper += 1) {
    for (let middle = 0; middle <= 4; middle += 1) {
      for (let lower = 0; lower <= 4; lower += 1) expectedKeys.push(`${upper}${middle}${lower}`);
    }
  }
  assert.deepEqual([...new Set(data.cases.map((entry) => entry.stateKey))].sort(), expectedKeys.sort());

  for (const entry of data.cases) {
    for (const field of ["name", "figure", "image", "commentary", "poem", "source"]) {
      assert.ok(entry[field]?.trim(), `${entry.stateKey}缺少${field}`);
    }
    assert.doesNotMatch(JSON.stringify(entry), /\{\{|\}\}|待录入|待錄入|待核/u);
  }
});

test("固定棋位对应《灵棋经》原卦名与原辞", () => {
  const byKey = new Map(data.cases.map((entry) => [entry.stateKey, entry]));
  assert.equal(byKey.get("111").name, "大通卦");
  assert.equal(byKey.get("112").name, "漸泰卦");
  assert.equal(byKey.get("123").name, "年豐卦");
  assert.equal(byKey.get("010").name, "發陽卦");
  assert.equal(byKey.get("000").name, "純隂鏝卦");
  assert.equal(byKey.get("000").figure, "混沌未判之象");
  assert.doesNotMatch(byKey.get("004").poem, /純隂鏝卦/u);
});
