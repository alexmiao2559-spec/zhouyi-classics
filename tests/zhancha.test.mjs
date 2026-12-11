import assert from "node:assert/strict";
import test from "node:test";

import { ZHANCHA_ENGINE } from "../app/engines/zhancha.js";
import {
  ZHANCHA_FIRST_WHEELS,
  ZHANCHA_THIRD_RESULTS,
  ZHANCHA_THIRD_WHEELS,
} from "../app/data/zhancha-data.js";

const PREPARATION = "已完成礼敬、发愿、供养、称名千遍和祈请";
const GROUP_ONE = "第一组十轮：十善十恶";
const GROUP_TWO = "第二组三轮：身口意业的久近与强弱";
const GROUP_THREE = "第三组六轮：三世果报与所问事项";

function run(inputs, context = {}) {
  return ZHANCHA_ENGINE.run(inputs, context);
}

function assertCanonicalOutput(output) {
  assert.ok(output && typeof output === "object");
  assert.ok(output.stages.length >= 3);
  for (const stage of output.stages) assert.ok(stage.title?.trim() && stage.detail?.trim());
  assert.ok(output.result.title?.trim() && output.result.subtitle?.trim());
  assert.ok(output.result.items.length >= 2);
  assert.ok(output.passages.length >= 1);
  for (const passage of output.passages) {
    assert.ok(passage.title?.trim());
    assert.ok(passage.original?.trim());
    assert.ok(passage.explanation?.trim());
    assert.match(passage.source, /^《占察善恶业报经》卷上/u);
    assert.doesNotMatch(passage.source, /https?:|版本|校勘|哈希|维基/u);
    assert.equal((passage.explanation.match(/[。！？]/gu) ?? []).length, 1);
  }
  assert.ok(output.analysis.paragraphs.length >= 1);
  assert.ok(output.analysis.direct?.trim());
}

test("卷上第三组一百八十九相连续完整，并保留首尾经文", () => {
  assert.equal(ZHANCHA_THIRD_RESULTS.length, 189);
  assert.deepEqual(ZHANCHA_THIRD_RESULTS.map((entry) => entry.number), Array.from({ length: 189 }, (_, index) => index + 1));
  assert.equal(ZHANCHA_THIRD_RESULTS[0].original, "一者、求上乘得不退；");
  assert.equal(ZHANCHA_THIRD_RESULTS[109].original, "一百一十者、所向處爲魔網；");
  assert.equal(ZHANCHA_THIRD_RESULTS[188].original, "一百八十九者、捨身已住上乘。");
  assert.equal(new Set(ZHANCHA_THIRD_RESULTS.map((entry) => entry.original)).size, 189);
  for (const entry of ZHANCHA_THIRD_RESULTS) {
    assert.ok(entry.explanation.trim());
    assert.equal((entry.explanation.match(/[。！？]/gu) ?? []).length, 1);
  }
});

test("第一组固定十轮，逐轮显示对应十善、十恶或空白", () => {
  assert.equal(ZHANCHA_FIRST_WHEELS.length, 10);
  assert.deepEqual(
    ZHANCHA_FIRST_WHEELS.map(({ domain, good, evil }) => ({ domain, good, evil })),
    [
      { domain: "身", good: "不杀生", evil: "杀生" },
      { domain: "身", good: "不偷盗", evil: "偷盗" },
      { domain: "身", good: "不邪淫", evil: "邪淫" },
      { domain: "口", good: "不妄语", evil: "妄语" },
      { domain: "口", good: "不两舌", evil: "两舌" },
      { domain: "口", good: "不恶口", evil: "恶口" },
      { domain: "口", good: "不绮语", evil: "绮语" },
      { domain: "意", good: "不贪欲", evil: "贪欲" },
      { domain: "意", good: "不瞋恚", evil: "瞋恚" },
      { domain: "意", good: "正见", evil: "邪见" },
    ],
  );

  const output = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_ONE,
    mode: "录入实物轮相",
    "wheel-record": ["善", "恶", "空", "善", "恶", "空", "善", "恶", "空", "善"],
  });

  assertCanonicalOutput(output);
  assert.deepEqual(
    output.record.casts.map(({ state, karma }) => ({ state, karma })),
    [
      { state: "善", karma: "不杀生" },
      { state: "恶", karma: "偷盗" },
      { state: "空", karma: null },
      { state: "善", karma: "不妄语" },
      { state: "恶", karma: "两舌" },
      { state: "空", karma: null },
      { state: "善", karma: "不绮语" },
      { state: "恶", karma: "贪欲" },
      { state: "空", karma: null },
      { state: "善", karma: "正见" },
    ],
  );
  assert.equal(output.result.items.find((item) => item.label === "第一组十轮记录")?.value, "善 恶 空 善 恶 空 善 恶 空 善");
  assert.match(output.stages.map((entry) => entry.detail).join("\n"), /第一轮.*第十轮/u);
});

test("没有完成经文前行时，三组木轮都不能启动", () => {
  for (const group of [GROUP_ONE, GROUP_TWO, GROUP_THREE]) {
    assert.throws(
      () => run({ preparation: "未完成", "wheel-group": group, mode: "录入实物轮相", "wheel-record": [] }),
      /礼敬.*发愿.*称名/u,
    );
  }
});

test("第二组只承接第一组已命中的具体身口意业，并且只投所属的一轮", () => {
  const first = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_ONE,
    mode: "录入实物轮相",
    "wheel-record": ["恶", "空", "空", "善", "空", "空", "空", "空", "空", "空"],
  });

  const second = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_TWO,
    mode: "录入实物轮相",
    "first-group-record": "恶 空 空 善 空 空 空 空 空 空",
    "selected-karma": "杀生",
    "wheel-record": "恶久强",
  });

  assertCanonicalOutput(second);
  assert.deepEqual(second.record.cast, {
    domain: "身",
    selectedKarma: "杀生",
    face: "恶久强",
    polarity: "恶",
    duration: "久",
    strength: "强",
    corresponding: true,
  });
  assert.match(second.stages.map((entry) => entry.detail).join("\n"), /身轮/u);
  assert.doesNotMatch(second.stages.map((entry) => entry.detail).join("\n"), /身、口、意三轮同投/u);

  assert.throws(
    () => run({ preparation: PREPARATION, "wheel-group": GROUP_TWO, firstGroup: first.record.casts, selectedKarma: "妄语", "wheel-record": "恶久强", mode: "录入实物轮相" }),
    /第一组.*没有命中/u,
  );
  assert.throws(
    () => run({ preparation: PREPARATION, "wheel-group": GROUP_TWO, firstGroup: first.record.casts, selectedKarma: "杀生", "wheel-record": ["恶久强", "善久强", "恶近弱"], mode: "录入实物轮相" }),
    /只能投.*一轮/u,
  );
});

test("第二组善恶字面与第一组所选业不相应时明确作废", () => {
  const first = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_ONE,
    mode: "录入实物轮相",
    "wheel-record": ["恶", "空", "空", "空", "空", "空", "空", "空", "空", "空"],
  });
  const output = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_TWO,
    mode: "录入实物轮相",
    firstGroup: first.record.casts,
    selectedKarma: "杀生",
    "wheel-record": "善近弱",
  });

  assert.equal(output.record.cast.corresponding, false);
  assert.match(output.result.title, /不相应/u);
  assert.match(output.analysis.direct, /不能作为有效结果/u);
});

test("第三组六轮每投各出三数或空，六轮同投三次后按总数定位经文", () => {
  assert.deepEqual(ZHANCHA_THIRD_WHEELS.map((wheel) => wheel.faces), [
    [1, 2, 3, null],
    [4, 5, 6, null],
    [7, 8, 9, null],
    [10, 11, 12, null],
    [13, 14, 15, null],
    [16, 17, 18, null],
  ]);

  const output = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_THREE,
    mode: "录入实物轮相",
    "wheel-record": [
      [1, 4, 7, 10, 13, 16],
      [2, 5, 8, 11, 14, 17],
      [3, 6, 9, 12, 15, 18],
    ],
  });

  assertCanonicalOutput(output);
  assert.equal(output.record.total, 171);
  assert.equal(output.record.throws.length, 3);
  assert.ok(output.record.throws.every((cast) => cast.length === 6));
  assert.equal(output.passages.at(-1).original, "一百七十一者、曾得聞深法來；");
  assert.match(output.stages.map((entry) => entry.detail).join("\n"), /第一投.*第二投.*第三投/u);
});

test("第三组三投十八面全空时返回经文的无所有，不映射数字相", () => {
  const output = run({
    preparation: PREPARATION,
    "wheel-group": GROUP_THREE,
    mode: "录入实物轮相",
    "wheel-record": Array.from({ length: 3 }, () => Array(6).fill("空")),
  });

  assertCanonicalOutput(output);
  assert.equal(output.record.total, 0);
  assert.equal(output.record.noPossession, true);
  assert.match(output.result.title, /无所有/u);
  assert.match(output.passages.at(-1).original, /三擲而皆無所見者，此人則名已得無所有也/u);
  assert.doesNotMatch(output.result.subtitle, /第0相/u);
});

test("第三组拒绝少投、每投少轮或写到别轮的数字", () => {
  const base = { preparation: PREPARATION, "wheel-group": GROUP_THREE, mode: "录入实物轮相" };
  assert.throws(() => run({ ...base, "wheel-record": [[1, 4, 7, 10, 13, 16]] }), /共三投/u);
  assert.throws(
    () => run({ ...base, "wheel-record": [[1, 4, 7, 10, 13], [1, 4, 7, 10, 13, 16], [1, 4, 7, 10, 13, 16]] }),
    /每投六轮/u,
  );
  assert.throws(
    () => run({ ...base, "wheel-record": [[4, 4, 7, 10, 13, 16], [1, 4, 7, 10, 13, 16], [1, 4, 7, 10, 13, 16]] }),
    /第一轮.*一、二、三或空/u,
  );
});

test("程序投第三组确实调用十八次随机数，并按三次六轮保留记录", () => {
  let calls = 0;
  const output = run(
    { preparation: PREPARATION, "wheel-group": GROUP_THREE, mode: "程序逐次投轮" },
    { random: () => { calls += 1; return 0; } },
  );
  assert.equal(calls, 18);
  assert.deepEqual(output.record.throws, Array.from({ length: 3 }, () => [1, 4, 7, 10, 13, 16]));
  assert.equal(output.record.total, 153);
});
