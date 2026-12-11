import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { QUESTION_IMPLEMENT_ENGINES } from "../app/engines/question-implements.js";

const corpus = JSON.parse(await readFile(new URL("../app/data/taixuan-corpus.json", import.meta.url), "utf8"));
const modern = JSON.parse(await readFile(new URL("../app/data/taixuan-modern-explanations.json", import.meta.url), "utf8"));

const expectedHeadNames = corpus.heads.map((head) => head.name);
const expectedPraiseKeys = corpus.heads.flatMap((head) => head.praises.map((praise) => `${head.name}-${praise.number}`));
const forbiddenWording = /这段|这是(?:原书|古文|赞辞)|古注解释为|按原文|本次判为|建议|应该|最好|务必|不妨|可以考虑|保证|一定会/u;

function sorted(values) {
  return [...values].sort((left, right) => left.localeCompare(right, "zh-Hans-CN"));
}

function assertModernSentence(value, key) {
  assert.equal(typeof value, "string", `${key} 不是字符串`);
  assert.ok(value.trim().length >= 16, `${key} 解释过短`);
  assert.match(value, /[，。；：！？]/u, `${key} 缺少中文标点`);
  assert.doesNotMatch(value, forbiddenWording, `${key} 含模板或建议措辞`);
}

test("太玄现代解释严格覆盖八十一首与七百二十九赞", () => {
  assert.equal(corpus.heads.length, 81);
  assert.equal(corpus.heads.reduce((sum, head) => sum + head.praises.length, 0), 729);
  assert.deepEqual(sorted(Object.keys(modern.heads)), sorted(expectedHeadNames));
  assert.deepEqual(sorted(Object.keys(modern.praises)), sorted(expectedPraiseKeys));

  const allValues = [];
  for (const head of corpus.heads) {
    const headExplanation = modern.heads[head.name];
    assertModernSentence(headExplanation, `${head.name}首辞`);
    assert.notEqual(headExplanation.replace(/[\s，。；：！？、“”]/gu, ""), head.statement.replace(/[\s，。；：！？、“”]/gu, ""));
    allValues.push(headExplanation);
    for (const praise of head.praises) {
      const key = `${head.name}-${praise.number}`;
      const praiseExplanation = modern.praises[key];
      assertModernSentence(praiseExplanation, key);
      const normalized = praiseExplanation.replace(/[\s，。；：！？、“”]/gu, "");
      assert.notEqual(normalized, praise.original.replace(/[\s，。；：！？、“”]/gu, ""), `${key} 照抄赞辞`);
      assert.notEqual(normalized, praise.measure.replace(/[\s，。；：！？、“”]/gu, ""), `${key} 照抄测曰`);
      allValues.push(praiseExplanation);
    }
  }
  assert.equal(new Set(allValues).size, 810, "现代解释存在整句重复");
});

test("太玄真实入口把首辞与本赞专属现代解释送入页面和最终解析", () => {
  const head = corpus.heads.find((entry) => entry.name === "交");
  const praise = head.praises[5];
  const output = QUESTION_IMPLEMENT_ENGINES.taixuan.run(
    { mode: "录入六次余数", remainders: "7 8 9 7 8 9" },
    { now: () => new Date("2026-08-25T10:30:00+08:00"), random: () => 0 },
  );

  assert.equal(output.passages.length, 3);
  const headPassage = output.passages.find((item) => /首辞$/u.test(item.title));
  const praisePassage = output.passages.find((item) => /赞辞与测曰$/u.test(item.title));
  assert.equal(headPassage.explanation, modern.heads[head.name]);
  assert.equal(praisePassage.explanation, modern.praises[`${head.name}-${praise.number}`]);
  assert.match(praisePassage.original, new RegExp(praise.original, "u"));
  assert.match(praisePassage.original, new RegExp(praise.measure, "u"));
  assert.ok(output.analysis.direct.includes(praisePassage.explanation));
  assert.ok(!output.analysis.direct.includes(praise.original));
  assert.ok(!output.analysis.direct.includes(praise.measure));
  assert.match(output.analysis.direct, /原文没有另判吉凶/u);
});

test("太玄七百二十九种真实组合逐条使用对应现代解释", () => {
  const signatures = new Set();
  for (const head of corpus.heads) {
    for (const praise of head.praises) {
      const kindDigit = Math.floor((praise.number - 1) / 3) + 1;
      const levelDigit = ((praise.number - 1) % 3) + 1;
      const remainders = [head.digits.fang, head.digits.zhou, head.digits.bu, head.digits.jia, kindDigit, levelDigit]
        .map((digit) => digit + 6)
        .join(" ");
      const output = QUESTION_IMPLEMENT_ENGINES.taixuan.run(
        { mode: "录入六次余数", remainders },
        { now: () => new Date("2026-08-25T10:30:00+08:00"), random: () => 0 },
      );
      const headPassage = output.passages.find((item) => /首辞$/u.test(item.title));
      const praisePassage = output.passages.find((item) => /赞辞与测曰$/u.test(item.title));
      const praiseExplanation = modern.praises[`${head.name}-${praise.number}`];

      assert.equal(output.passages.length, 3);
      assert.equal(headPassage.explanation, modern.heads[head.name]);
      assert.equal(headPassage.source, `《太玄经》${head.name}首`);
      assert.equal(praisePassage.explanation, praiseExplanation);
      assert.equal(praisePassage.source, praise.source);
      assert.match(praisePassage.source, /^《太玄经》.+首第[1-9]赞$/u);
      assert.ok(praisePassage.original.includes(praise.original));
      assert.ok(praisePassage.original.includes(`《测曰》${praise.measure}`));
      assert.ok(output.analysis.direct.includes(praiseExplanation));
      assert.ok(!output.analysis.direct.includes(praise.original), `${head.name}-${praise.number} 最终解析照抄赞辞`);
      assert.ok(!output.analysis.direct.includes(praise.measure), `${head.name}-${praise.number} 最终解析照抄测曰`);
      assert.match(output.analysis.direct, /原文没有另判吉凶/u);
      assert.doesNotMatch(output.analysis.direct, forbiddenWording);
      signatures.add(`${output.result.title}|${praisePassage.explanation}`);
    }
  }
  assert.equal(signatures.size, 729);
});
