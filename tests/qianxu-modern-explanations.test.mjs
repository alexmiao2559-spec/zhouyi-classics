import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  QUESTION_IMPLEMENT_ENGINES,
  QUESTION_IMPLEMENT_INTERNALS,
} from "../app/engines/question-implements.js";

const corpus = JSON.parse(await readFile(new URL("../app/data/qianxu-corpus.json", import.meta.url), "utf8"));
const modern = JSON.parse(await readFile(new URL("../app/data/qianxu-modern-explanations.json", import.meta.url), "utf8"));
const NOW = () => new Date("2026-08-25T10:30:00+08:00");

function sorted(values) {
  return [...values].sort((left, right) => left.localeCompare(right, "zh-Hans-CN"));
}

test("《潜虚》现代解释与五十五名、三百六十四条一至七变严格同键", () => {
  const expectedNames = corpus.names.map((entry) => entry.name);
  const expectedVariants = corpus.names
    .filter((entry) => entry.divinable)
    .flatMap((entry) => entry.variants.map((variant) => `${entry.name}-${variant.position}`));

  assert.deepEqual(sorted(Object.keys(modern.names)), sorted(expectedNames));
  assert.deepEqual(sorted(Object.keys(modern.variants)), sorted(expectedVariants));
  assert.equal(expectedNames.length, 55);
  assert.equal(expectedVariants.length, 364);

  for (const entry of corpus.names) {
    const explanation = modern.names[entry.name];
    assert.equal(explanation, explanation.trim(), `${entry.name}名义现代解释首尾有空白`);
    assert.ok(explanation.length >= 8, `${entry.name}名义现代解释过短`);
    assert.notEqual(explanation, entry.definition, `${entry.name}名义仍是古文原句`);
    assert.doesNotMatch(explanation, /这段给|这个名所指|古注解释为|按原文处理/u);

    if (!entry.divinable) continue;
    for (const variant of entry.variants) {
      const key = `${entry.name}-${variant.position}`;
      const text = modern.variants[key];
      assert.equal(text, text.trim(), `${key}现代解释首尾有空白`);
      assert.ok(text.length >= 8, `${key}现代解释过短`);
      assert.notEqual(text, variant.original, `${key}仍是变辞原句`);
      assert.notEqual(text, variant.explanation, `${key}仍是古注原句`);
      assert.doesNotMatch(text, /这段给|这个变位|古注解释为|按原文处理/u);
    }
  }
});

test("P10 实际结果为每一名和一至七变绑定对应现代解释", () => {
  const pairByName = new Map();
  for (let first = 1; first <= 10; first += 1) {
    for (let second = 1; second <= 10; second += 1) {
      const name = QUESTION_IMPLEMENT_INTERNALS.qianxuNameFor(first, second);
      if (!pairByName.has(name)) pairByName.set(name, [first, second]);
    }
  }

  for (const entry of corpus.names) {
    const [first, second] = pairByName.get(entry.name);
    const nameOutput = QUESTION_IMPLEMENT_ENGINES.qianxu.run(
      { mode: "录入分策结果", record: `${first} ${second} 1` },
      { now: NOW, random: () => 0 },
    );
    assert.equal(
      nameOutput.passages.find((passage) => passage.title === `${entry.name}名义`)?.explanation,
      modern.names[entry.name],
      `${entry.name}名义没有使用现代解释表`,
    );

    if (!entry.divinable) {
      assert.ok(nameOutput.analysis.direct.includes(modern.names[entry.name]), `${entry.name}直白解析没有说明名义`);
      continue;
    }
    for (const variant of entry.variants) {
      const output = QUESTION_IMPLEMENT_ENGINES.qianxu.run(
        { mode: "录入分策结果", record: `${first} ${second} ${variant.position}` },
        { now: NOW, random: () => 0 },
      );
      assert.equal(
        output.passages.find((passage) => passage.title === `${entry.name}${variant.label}变`)?.explanation,
        modern.variants[`${entry.name}-${variant.position}`],
        `${entry.name}${variant.label}变没有使用现代解释表`,
      );
      assert.ok(
        output.analysis.direct.includes(modern.variants[`${entry.name}-${variant.position}`]),
        `${entry.name}${variant.label}变直白解析没有说明本条变辞`,
      );
      assert.doesNotMatch(
        JSON.stringify(output.analysis),
        /可以按所问的方向推进|现在不宜推进|先停下来避开风险|可以做|守住正当做法|现在不宜强行推进/u,
        `${entry.name}${variant.label}变混入古文没有给出的行动建议`,
      );
    }
  }
});
