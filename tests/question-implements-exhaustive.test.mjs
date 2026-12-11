import assert from "node:assert/strict";
import test from "node:test";

import { QUESTION_IMPLEMENT_ENGINES } from "../app/engines/question-implements.js";

const NOW = () => new Date("2026-08-25T10:30:00+08:00");

function contextWith(values, counter = { calls: 0 }) {
  let index = 0;
  return {
    counter,
    context: {
      now: NOW,
      random() {
        counter.calls += 1;
        const value = values[index] ?? values.at(-1) ?? 0;
        index += 1;
        return value;
      },
    },
  };
}

function assertComplete(output) {
  assert.ok(output.stages.length >= 3);
  assert.ok(output.result.title?.trim());
  assert.ok(output.result.subtitle?.trim());
  assert.ok(output.result.items.length >= 2);
  assert.ok(output.passages.length >= 1);
  for (const item of output.passages) {
    assert.ok(item.original?.trim());
    assert.ok(item.explanation?.trim());
    assert.ok(item.source?.trim());
  }
  assert.ok(output.analysis.paragraphs.length >= 1);
  assert.ok(output.analysis.direct?.trim());
}

test("太玄三的六次方共七百二十九种组合逐一落到唯一的首与赞", () => {
  const signatures = new Set();
  for (let fang = 1; fang <= 3; fang += 1) {
    for (let zhou = 1; zhou <= 3; zhou += 1) {
      for (let bu = 1; bu <= 3; bu += 1) {
        for (let jia = 1; jia <= 3; jia += 1) {
          for (let kind = 1; kind <= 3; kind += 1) {
            for (let level = 1; level <= 3; level += 1) {
              const values = [fang, zhou, bu, jia, kind, level].map((value) => value + 6).join(" ");
                const output = QUESTION_IMPLEMENT_ENGINES.taixuan.run({ mode: "录入六次余数", remainders: values }, { now: NOW, random: () => 0 });
                assertComplete(output);
                assert.ok(output.analysis.direct.includes(output.passages.find((item) => /赞辞与测曰$/u.test(item.title)).explanation));
                assert.match(output.analysis.direct, /原文没有另判吉凶/u);
              assert.doesNotMatch(output.analysis.direct, /可以.*推进|不宜.*推进|正面用语|警戒用语|原文没有直接写吉凶/u);
              signatures.add(`${output.result.title}|${output.result.items.find((item) => item.label === "四位").value}`);
            }
          }
        }
      }
    }
  }
  assert.equal(signatures.size, 729);
});

test("太玄程序模式每一算真实分策两次，六算共调用十二次随机函数", () => {
  const { context, counter } = contextWith([0.02, 0.27, 0.41, 0.66, 0.13, 0.91, 0.34, 0.72, 0.19, 0.58, 0.46, 0.84]);
  const output = QUESTION_IMPLEMENT_ENGINES.taixuan.run({ mode: "程序演示分策" }, context);
  assertComplete(output);
  assert.equal(counter.calls, 12);
  assert.equal(output.stages.filter((stage) => /^第\d算$/u.test(stage.title)).length, 6);
});

test("潜虚一百个有序主客组合覆盖五十五名与二百六十条可占变辞", () => {
  const names = new Set();
  const divinableVariants = new Set();
  for (let first = 1; first <= 10; first += 1) {
    for (let second = 1; second <= 10; second += 1) {
      for (let change = 2; change <= 6; change += 1) {
        const output = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "录入分策结果", record: `${first} ${second} ${change}` }, { now: NOW, random: () => 0 });
        assertComplete(output);
        const name = output.result.title.match(/^([^ ·]+)/u)?.[1];
        assert.ok(name);
        names.add(name);
        if (!/不占/u.test(output.result.title)) divinableVariants.add(`${name}-${change}`);
      }
    }
  }
  assert.equal(names.size, 55);
  assert.equal(divinableVariants.size, 260);
});

test("潜虚程序模式每次都先合回七十策；无变名不做第三次分策", () => {
  const noChange = contextWith([0, 0.999]);
  const noChangeOutput = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "程序演示分策" }, noChange.context);
  assert.match(noChangeOutput.result.title, /元.*不占/u);
  assert.equal(noChange.counter.calls, 2);
  assert.equal(noChangeOutput.stages.some((stage) => stage.title === "七揲取变"), false);

  const divinable = contextWith([0, 0, 0.3]);
  const divinableOutput = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "程序演示分策" }, divinable.context);
  assertComplete(divinableOutput);
  assert.equal(divinable.counter.calls, 3);
  assert.equal(divinableOutput.stages.some((stage) => stage.title === "七揲取变"), true);
});

test("灵棋程序模式逐枚投十二棋，固定调用十二次随机函数", () => {
  const values = [0.1, 0.8, 0.2, 0.9, 0.7, 0.6, 0.3, 0.4, 0.9, 0.1, 0.8, 0.2];
  const { context, counter } = contextWith(values);
  const output = QUESTION_IMPLEMENT_ENGINES.lingqi.run({ mode: "程序摇棋" }, context);
  assertComplete(output);
  assert.equal(counter.calls, 12);
  assert.match(output.result.items[0].value, /上2·中2·下2/u);
});

test("小六壬按原书从月下起日、日上起时保留边界锚点", () => {
  const january = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2024-02-10T00:30" });
  assert.match(january.result.title, /大安/u);
  assert.doesNotMatch(JSON.stringify(january.stages), /初一顺移一位/u);
  const february = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2024-03-10T00:30" });
  assert.match(february.result.title, /留連/u);
  const wrap = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2023-01-21T21:30" });
  assert.match(wrap.result.title, /赤口/u);
  assertComplete(wrap);
});

test("杯珓程序模式恰掷两枚，同面组合不补写吉凶", () => {
  const { context, counter } = contextWith([0.1, 0.9]);
  const mixed = QUESTION_IMPLEMENT_ENGINES.jiaobei.run({ question: "是否出门", mode: "程序掷杯珓" }, context);
  assert.equal(counter.calls, 2);
  assert.match(mixed.result.title, /吉示/u);
  for (const result of ["两面皆俯", "两面皆仰"]) {
    const output = QUESTION_IMPLEMENT_ENGINES.jiaobei.run({ mode: "录入实物结果", result }, { random: () => 0, now: NOW });
    assert.match(output.result.title, /原书未载判辞/u);
    assert.doesNotMatch(output.analysis.direct, /大吉|大凶|同意|否决/u);
    assert.doesNotMatch(output.analysis.direct, /重新问珓|再掷|重掷/u);
    assert.match(output.analysis.direct, /不能据此判允或不允/u);
  }
});

test("关帝签程序模式只取一次随机数并覆盖第一签与第一百签", () => {
  for (const [randomValue, expected] of [[0, 1], [0.999999, 100]]) {
    const { context, counter } = contextWith([randomValue]);
    const output = QUESTION_IMPLEMENT_ENGINES.lingqian.run({ mode: "程序摇签" }, context);
    assertComplete(output);
    assert.equal(counter.calls, 1);
    assert.match(output.result.title, new RegExp(`第${expected}签`, "u"));
  }
});
