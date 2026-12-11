import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { buildReadingSummary, selectReadings } from "../app/reading.js";

const passage = (id) => ({ passage_id: id, original_text: id });
const hexagram = (number, name) => ({
  number,
  name,
  judgment: passage(`${name}-judgment`),
  lines: Array.from({ length: 6 }, (_, index) => ({
    position: index + 1,
    ...passage(`${name}-line-${index + 1}`),
  })),
  special_lines: number === 1
    ? [{ selector: "use_nine", ...passage("乾-use-nine") }]
    : number === 2
      ? [{ selector: "use_six", ...passage("坤-use-six") }]
      : [],
});

const primary = hexagram(11, "泰");
const relating = hexagram(12, "否");

function select(movingLines, primaryHexagram = primary, relatingHexagram = relating) {
  return selectReadings(
    { movingLines },
    primaryHexagram,
    relatingHexagram,
    { moving_count: movingLines.length },
  );
}

test("零至五动爻分别选中应读的卦辞或爻辞", () => {
  assert.deepEqual(select([]).items.map((item) => item.passage.passage_id), ["泰-judgment"]);
  assert.deepEqual(select([3]).items.map((item) => item.passage.passage_id), ["泰-line-3"]);
  assert.deepEqual(select([2, 5]).items.map((item) => [item.passage.passage_id, item.emphasized]), [
    ["泰-line-2", false],
    ["泰-line-5", true],
  ]);
  assert.deepEqual(select([1, 3, 6]).items.map((item) => item.passage.passage_id), [
    "泰-judgment",
    "否-judgment",
  ]);
  assert.deepEqual(select([1, 3, 4, 6]).items.map((item) => [item.passage.passage_id, item.emphasized]), [
    ["否-line-2", true],
    ["否-line-5", false],
  ]);
  assert.deepEqual(select([1, 2, 4, 5, 6]).items.map((item) => item.passage.passage_id), [
    "否-line-3",
  ]);
});

test("六爻全动时乾坤取用九用六，其他卦取之卦卦辞", () => {
  const qian = hexagram(1, "乾");
  const kun = hexagram(2, "坤");
  assert.equal(select([1, 2, 3, 4, 5, 6], qian, kun).items[0].passage.passage_id, "乾-use-nine");
  assert.equal(select([1, 2, 3, 4, 5, 6], kun, qian).items[0].passage.passage_id, "坤-use-six");
  assert.equal(
    select([1, 2, 3, 4, 5, 6]).items[0].passage.passage_id,
    "否-judgment",
  );
});

test("规则动爻数与起卦结果不一致时拒绝取辞", () => {
  assert.throws(
    () => selectReadings({ movingLines: [1] }, primary, relating, { moving_count: 2 }),
    /取辞规则与本次动爻数量不一致/,
  );
});

test("真实《周易》数据中的乾用九、坤用六可被六变规则取出", async () => {
  const [zhouyi, rules] = await Promise.all([
    readFile(new URL("../app/data/zhouyi.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../app/data/dayan-reading-rules.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  const qian = zhouyi.hexagrams.find((item) => item.number === 1);
  const kun = zhouyi.hexagrams.find((item) => item.number === 2);
  const rule = rules.rules.find((item) => item.moving_count === 6);
  const cast = { movingLines: [1, 2, 3, 4, 5, 6] };

  const noMoving = selectReadings(
    { movingLines: [] },
    qian,
    qian,
    rules.rules.find((item) => item.moving_count === 0),
  );
  assert.match(noMoving.items[0].explanations[0].passage.original_text, /大哉乾元/u);
  assert.match(noMoving.items[0].explanations[1].passage.original_text, /天行健/u);

  const firstMoving = selectReadings(
    { movingLines: [1] },
    qian,
    kun,
    rules.rules.find((item) => item.moving_count === 1),
  );
  assert.match(firstMoving.items[0].explanations[0].passage.original_text, /陽在下也/u);

  assert.equal(
    selectReadings(cast, qian, kun, rule).items[0].passage.original_text,
    "用九：見羣龍无首，吉。",
  );
  assert.match(
    selectReadings(cast, qian, kun, rule).items[0].explanations[0].passage.original_text,
    /天德不可為首/u,
  );
  assert.equal(
    selectReadings(cast, kun, qian, rule).items[0].passage.original_text,
    "用六：利永貞。",
  );
});

test("解析归纳对应原文、本卦总纲和之卦参照", () => {
  const cast = { movingLines: [3] };
  const selected = selectReadings(cast, primary, relating, { moving_count: 1 });
  const summary = buildReadingSummary(cast, primary, relating, selected, "是否继续推进此事");

  assert.equal(summary.question, "是否继续推进此事");
  assert.equal(summary.decision, selected.guidance);
  assert.deepEqual(summary.focus.map((item) => item.heading), ["本卦三爻爻辞"]);
  assert.deepEqual(summary.primary.passages.map((item) => item.label), [
    "卦辞",
    "彖传",
    "象传·大象",
  ]);
  assert.deepEqual(summary.relating.passages.map((item) => item.label), [
    "卦辞",
    "彖传",
    "象传·大象",
  ]);
});

test("无动爻的总结不重复建立之卦参照", () => {
  const cast = { movingLines: [] };
  const selected = selectReadings(cast, primary, primary, { moving_count: 0 });
  const summary = buildReadingSummary(cast, primary, primary, selected, "");

  assert.equal(summary.question, "未填写");
  assert.equal(summary.relating, null);
  assert.equal(summary.focus[0].passage.passage_id, "泰-judgment");
});

test("总结保留二爻动、三爻动和四爻动的全部应读原文及主次", () => {
  const cases = [
    { moving: [2, 5], expected: ["泰-line-2", "泰-line-5"], emphasized: [false, true] },
    { moving: [1, 3, 6], expected: ["泰-judgment", "否-judgment"], emphasized: [false, false] },
    { moving: [1, 3, 4, 6], expected: ["否-line-2", "否-line-5"], emphasized: [true, false] },
  ];

  for (const entry of cases) {
    const cast = { movingLines: entry.moving };
    const selected = selectReadings(
      cast,
      primary,
      relating,
      { moving_count: entry.moving.length },
    );
    const summary = buildReadingSummary(cast, primary, relating, selected);
    assert.deepEqual(summary.focus.map((item) => item.passage.passage_id), entry.expected);
    assert.deepEqual(summary.focus.map((item) => item.emphasized), entry.emphasized);
    assert.equal(Boolean(summary.unresolved), entry.moving.length === 3);
  }
});

test("总结保留取辞规则对象和真实古籍篇章的完整来源字段", async () => {
  const [zhouyi, rules] = await Promise.all([
    readFile(new URL("../app/data/zhouyi.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../app/data/dayan-reading-rules.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  const qian = zhouyi.hexagrams.find((item) => item.number === 1);
  const kun = zhouyi.hexagrams.find((item) => item.number === 2);
  const rule = rules.rules.find((item) => item.moving_count === 1);
  const cast = { movingLines: [1] };
  const selected = selectReadings(cast, qian, kun, rule);
  const summary = buildReadingSummary(cast, qian, kun, selected, "来源校验", rule);
  const passages = [
    ...summary.focus.flatMap((item) => [
      item.passage,
      ...item.explanations.map((explanation) => explanation.passage),
    ]),
    ...summary.primary.passages.map((item) => item.passage),
    ...summary.relating.passages.map((item) => item.passage),
  ].filter(Boolean);

  assert.equal(summary.selectionRule, rule);
  assert.equal(summary.focus[0], selected.items[0]);
  for (const item of passages) {
    for (const field of ["passage_id", "location", "source_url", "sha256", "review_status"]) {
      assert.ok(item[field], `${item.passage_id ?? "unknown"} 缺少 ${field}`);
    }
  }
});
