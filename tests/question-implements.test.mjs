import assert from "node:assert/strict";
import test from "node:test";

import { QUESTION_IMPLEMENT_ENGINES } from "../app/engines/question-implements.js";
import { getMethodById } from "../app/methods.js";

const IDS = ["najia-liuyao", "taixuan", "qianxu", "lingqi", "xiaoliuren", "jiaobei", "zhancha", "lingqian"];
const FIXED_CONTEXT = {
  random: () => 0.314159,
  now: () => new Date("2026-08-25T10:30:00+08:00"),
};

const SAMPLES = {
  "najia-liuyao": { question: "这件事现在能不能推进？", "input-mode": "逐爻录入", lines: "7 8 9 6 7 8", "cast-time": "2026-08-25T12:00" },
  taixuan: { mode: "录入六次余数", remainders: "7 8 9 7 8 9" },
  qianxu: { mode: "录入分策结果", record: "1 2 6" },
  lingqi: { mode: "录入实物结果", upper: "1", middle: "2", lower: "3" },
  xiaoliuren: { question: "今天出门办事顺不顺？", "cast-time": "2026-09-23T12:00" },
  jiaobei: { question: "今天是否去办这件事？", mode: "录入实物结果", result: "一俯一仰" },
  zhancha: { preparation: "已完成礼敬、发愿、供养、称名千遍和祈请", "wheel-group": "第一组十轮：十善十恶", mode: "录入实物轮相", "wheel-record": "善 恶 空 善 恶 空 善 恶 空 善" },
  lingqian: { question: "这件事后续如何？", mode: "录入现实签号", number: "1" },
};

function assertComplete(output, id) {
  assert.ok(output.stages.length >= 3, `${id} 缺少过程步骤`);
  for (const stage of output.stages) assert.ok(stage.title?.trim() && stage.detail?.trim());
  assert.ok(output.result.title?.trim() && output.result.subtitle?.trim());
  assert.ok(output.result.items.length >= 2);
  for (const item of output.result.items) assert.ok(item.label?.trim() && String(item.value).trim());
  assert.ok(output.passages.length >= 1);
  for (const passage of output.passages) {
    assert.ok(passage.title?.trim() && passage.original?.trim() && passage.explanation?.trim() && passage.source?.trim());
    assert.doesNotMatch(passage.source, /https?:|版本|哈希|校勘|修订/u);
  }
  assert.ok(output.analysis.paragraphs.length >= 1);
  for (const paragraph of output.analysis.paragraphs) assert.ok(paragraph.title?.trim() && paragraph.text?.trim());
  assert.ok(output.analysis.direct?.trim());
}

test("八项占问与筮具引擎都从固定入口同步返回完整结果", () => {
  assert.deepEqual(Object.keys(QUESTION_IMPLEMENT_ENGINES).sort(), [...IDS].sort());
  for (const id of IDS) assertComplete(QUESTION_IMPLEMENT_ENGINES[id].run(SAMPLES[id], FIXED_CONTEXT), id);
});

test("纳甲六爻按自下而上六次钱数装本卦、动爻、之卦、世应、六亲和六神", () => {
  const output = QUESTION_IMPLEMENT_ENGINES["najia-liuyao"].run(SAMPLES["najia-liuyao"], FIXED_CONTEXT);
  assert.match(output.result.items.find((item) => item.label === "动爻").value, /三、四/u);
  assert.match(output.result.items.find((item) => item.label === "六爻装卦").detail, /世|应/u);
  assert.match(output.result.items.find((item) => item.label === "六爻装卦").detail, /父母|兄弟|子孙|妻财|官鬼/u);
  assert.match(output.analysis.direct, /这件事现在能不能推进/u);
  assert.throws(() => QUESTION_IMPLEMENT_ENGINES["najia-liuyao"].run({ "input-mode": "逐爻录入", lines: "7 8 9" }), /六次/u);
});

test("太玄六次余数定位四位、首序和完整赞辞", () => {
  const output = QUESTION_IMPLEMENT_ENGINES.taixuan.run(SAMPLES.taixuan, FIXED_CONTEXT);
  assert.equal(getMethodById("taixuan").name, "太玄定首取赞");
  assert.match(output.result.subtitle, /交首/u);
  assert.match(output.result.items.find((item) => item.label === "赞位").value, /上福|第六赞/u);
  const selectedPassage = output.passages.find((item) => /赞辞与测曰$/u.test(item.title));
  assert.ok(output.analysis.direct.includes(selectedPassage.explanation));
  assert.ok(!output.analysis.direct.includes(selectedPassage.original));
  assert.match(output.analysis.direct, /原文没有另判吉凶/u);
  const other = QUESTION_IMPLEMENT_ENGINES.taixuan.run({ mode: "录入六次余数", remainders: "7 8 9 7 7 7" }, FIXED_CONTEXT);
  assert.notEqual(output.analysis.direct, other.analysis.direct);
  assert.ok(other.analysis.direct.includes(other.passages.find((item) => /赞辞与测曰$/u.test(item.title)).explanation));
  const programWords = [
    ...output.passages.map((item) => item.explanation),
    ...output.analysis.paragraphs.map((item) => item.text),
    output.analysis.direct,
  ].join("\n");
  assert.doesNotMatch(programWords, /可以.*推进|不宜.*推进|正面用语|警戒用语|原文没有直接写吉凶/u);
  assert.match(output.passages.map((item) => item.original).join("\n"), /大圈閎閎/u);
  assert.match(output.passages.map((item) => item.source).join("\n"), /《太玄经》“玄数”/u);
  assert.throws(() => QUESTION_IMPLEMENT_ENGINES.taixuan.run({ mode: "录入六次余数", remainders: "7 8 6 7 8 9" }), /七、八或九/u);
});

test("潜虚按完整主客表定名、按阴阳取显幽，初上与元余齐照原法不占", () => {
  const yang = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "录入分策结果", record: "1 2 6" }, FIXED_CONTEXT);
  assert.match(yang.result.title, /裒.*六变.*吉/u);
  assert.match(yang.result.items.find((item) => item.label === "所用判辞").value, /显.*吉/u);

  const yin = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "录入分策结果", record: "2 1 3" }, FIXED_CONTEXT);
  assert.match(yin.result.title, /裒.*三变.*吉/u);
  assert.match(yin.result.items.find((item) => item.label === "所用判辞").value, /幽.*吉/u);

  const noChange = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "录入分策结果", record: "6 9 4" }, FIXED_CONTEXT);
  assert.match(noChange.result.title, /餘.*不占/u);
  const top = QUESTION_IMPLEMENT_ENGINES.qianxu.run({ mode: "录入分策结果", record: "10 3 7" }, FIXED_CONTEXT);
  assert.match(top.result.title, /興.*上不占/u);
  for (const output of [noChange, top]) {
    assert.match(output.analysis.direct, /按原法不占，这次不能据此判吉凶/u);
    assert.doesNotMatch(JSON.stringify(output), /重新筮问|再筮|重筮/u);
  }
  assert.match(noChange.passages.map((item) => item.source).join("\n"), /《潜虚述义》卷三“餘”/u);
  assert.match(top.passages.map((item) => item.source).join("\n"), /《潜虚述义》卷三“興”上变/u);
});

test("灵棋三组字面数固定定位，一二三为年丰卦，零值也不会落空", () => {
  const output = QUESTION_IMPLEMENT_ENGINES.lingqi.run(SAMPLES.lingqi, FIXED_CONTEXT);
  assert.match(output.result.title, /年[丰豐]卦/u);
  assertComplete(QUESTION_IMPLEMENT_ENGINES.lingqi.run({ mode: "录入实物结果", upper: 0, middle: 0, lower: 0 }, FIXED_CONTEXT), "lingqi-000");
});

test("小六壬由公历自动换定农历月日时支，再按月下起日、日上起时顺数", () => {
  const output = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run(SAMPLES.xiaoliuren, FIXED_CONTEXT);
  assert.match(output.result.title, /留連/u);
  assert.match(output.analysis.direct, /今天出门办事顺不顺/u);

  const meanings = [
    ["2024-02-10T00:30", "百事皆吉，失物仍在，行人尚未动身。"],
    ["2024-02-10T01:30", "诸事难成，谋求尚不明朗，官事只宜缓办。"],
    ["2024-02-10T03:30", "喜讯即将到来，行人会来，公事可了结。"],
    ["2024-02-10T05:30", "有口舌与官灾，行人会受惊。"],
    ["2024-02-10T07:30", "行人会到，交往与交易有利。"],
    ["2024-02-10T09:30", "求财无利，行人有灾，诸事难成。"],
  ];
  for (const [castTime, meaning] of meanings) {
    const fixed = QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": castTime }, FIXED_CONTEXT);
    assert.equal(fixed.passages.find((passage) => /占辞$/u.test(passage.title)).explanation, meaning);
    assert.ok(fixed.analysis.direct.includes(meaning));
  }
  assert.match(QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": "2024-02-10T09:30" }, FIXED_CONTEXT).result.subtitle, /公历2024年2月10日09:30.*农历2024年正月初一巳时/u);
  assert.doesNotMatch(JSON.stringify(meanings.map(([castTime]) => QUESTION_IMPLEMENT_ENGINES.xiaoliuren.run({ "cast-time": castTime }, FIXED_CONTEXT))), /推进|催逼|压下来|硬碰硬|继续投入/u);
});

test("杯珓只把一俯一仰判为原书明载的吉示", () => {
  const output = QUESTION_IMPLEMENT_ENGINES.jiaobei.run(SAMPLES.jiaobei, FIXED_CONTEXT);
  assert.match(output.result.title, /吉示/u);
  assert.match(output.analysis.direct, /今天是否去办这件事/u);
  for (const result of ["两面皆俯", "两面皆仰"]) {
    const same = QUESTION_IMPLEMENT_ENGINES.jiaobei.run({ ...SAMPLES.jiaobei, result }, FIXED_CONTEXT);
    assert.doesNotMatch(same.analysis.direct, /同意|否决|大吉|大凶/u);
  }
});

test("占察木轮要求先完成经文前行，三组随机和录入都可复现且不落空", () => {
  assert.throws(() => QUESTION_IMPLEMENT_ENGINES.zhancha.run({ ...SAMPLES.zhancha, preparation: "未完成" }, FIXED_CONTEXT), /礼敬/u);
  for (const group of ["第一组十轮：十善十恶", "第二组三轮：身口意业的久近与强弱", "第三组六轮：三世果报与所问事项"]) {
    const input = {
      preparation: "已完成礼敬、发愿、供养、称名千遍和祈请",
      "wheel-group": group,
      mode: "程序逐次投轮",
      "wheel-record": "",
      "first-group-record": "恶 空 空 空 空 空 空 空 空 空",
      "selected-karma": "杀生",
    };
    assert.deepEqual(QUESTION_IMPLEMENT_ENGINES.zhancha.run(input, FIXED_CONTEXT), QUESTION_IMPLEMENT_ENGINES.zhancha.run(input, FIXED_CONTEXT));
  }
});

test("关帝签一至一百号均能稳定定位，第一签使用固定签诗", () => {
  for (let number = 1; number <= 100; number += 1) {
    const output = QUESTION_IMPLEMENT_ENGINES.lingqian.run({ question: "所问之事", mode: "录入现实签号", number }, FIXED_CONTEXT);
    assertComplete(output, `lingqian-${number}`);
    assert.match(output.result.title, new RegExp(`第${number}签`, "u"));
  }
  const first = QUESTION_IMPLEMENT_ENGINES.lingqian.run(SAMPLES.lingqian, FIXED_CONTEXT);
  assert.match(first.passages.map((item) => item.original).join("\n"), /巍巍獨步向雲間/u);
  assert.throws(() => QUESTION_IMPLEMENT_ENGINES.lingqian.run({ ...SAMPLES.lingqian, number: 101 }, FIXED_CONTEXT), /一至一百/u);
});
