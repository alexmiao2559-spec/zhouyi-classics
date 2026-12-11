import assert from "node:assert/strict";
import test from "node:test";

import { buildPlainSummary, getHexagramTheme } from "../app/plain-summary.js";

const passage = (text) => ({ original_text: text });
const hexagram = (number, name) => ({ number, name });

function directPassage(text, plainExplanation, directConclusion) {
  return {
    original_text: text,
    plain_explanation: plainExplanation,
    direct_conclusion: directConclusion,
  };
}

function selected(headings, texts, emphasized = []) {
  return {
    items: headings.map((heading, index) => ({
      key: `item-${index + 1}`,
      heading,
      passage: passage(texts[index]),
      emphasized: emphasized[index] ?? false,
    })),
  };
}

function selectedDirectly(entries) {
  return {
    items: entries.map((entry, index) => ({
      key: `direct-item-${index + 1}`,
      heading: entry.heading,
      passage: directPassage(entry.text, entry.explanation, entry.conclusion),
      emphasized: entry.emphasized ?? false,
    })),
  };
}

const tai = hexagram(11, "泰");
const pi = hexagram(12, "否");

test("64卦均有独立主题", () => {
  const themes = Array.from({ length: 64 }, (_, index) => getHexagramTheme(index + 1));
  assert.ok(themes.every(Boolean));
  assert.equal(new Set(themes).size, 64);
  assert.equal(getHexagramTheme(11), "上下相通，安定顺畅");
  assert.equal(getHexagramTheme(64), "事情未成，审慎完成最后一步");
});

test("零动只总结本卦，不写之卦或变化方向", () => {
  const result = buildPlainSummary(
    { movingLines: [] },
    tai,
    tai,
    selected(["本卦卦辞"], ["小往大來，吉，亨。"], [true]),
    "是否继续",
  );

  assert.equal(result.movingCount, 0);
  assert.equal(result.change, null);
  assert.deepEqual(result.judgmentTerms, ["吉", "亨"]);
  assert.match(result.text, /本卦为泰卦/u);
  assert.doesNotMatch(result.text, /本次取|考变占/u);
  assert.doesNotMatch(result.text, /是否继续/u);
  assert.doesNotMatch(result.text, /之卦|转向/u);
});

test("一动说明所取爻辞、直接判断词和变化方向", () => {
  const result = buildPlainSummary(
    { movingLines: [3] },
    tai,
    pi,
    selected(["本卦三爻爻辞"], ["无平不陂，无往不復，艱貞无咎。"], [true]),
  );

  assert.deepEqual(result.focus, [
    { key: "item-1", heading: "本卦三爻爻辞", emphasized: true },
  ]);
  assert.deepEqual(result.judgmentTerms, ["貞", "无咎"]);
  assert.equal(result.change.to, "否卦：上下不交，闭塞待变");
  assert.doesNotMatch(result.text, /为主/u);
  assert.match(result.text, /由“上下相通，安定顺畅”转向“上下不交，闭塞待变”/u);
});

test("二动保留两条应读项及主次", () => {
  const result = buildPlainSummary(
    { movingLines: [2, 5] },
    tai,
    pi,
    selected(
      ["本卦二爻爻辞", "本卦五爻爻辞"],
      ["包荒，用馮河，不遐遺。", "帝乙歸妹，以祉元吉。"],
      [false, true],
    ),
  );

  assert.equal(result.focus.length, 2);
  assert.deepEqual(result.focus.map((item) => item.emphasized), [false, true]);
  assert.doesNotMatch(result.text, /为主/u);
  assert.deepEqual(result.judgmentTerms, ["元吉"]);
});

test("三动保留本卦与之卦两项", () => {
  const result = buildPlainSummary(
    { movingLines: [1, 3, 6] },
    tai,
    pi,
    selected(
      ["本卦卦辞（贞）", "之卦卦辞（悔）"],
      ["小往大來，吉，亨。", "否之匪人，不利君子貞。"],
    ),
  );

  assert.deepEqual(result.focus.map((item) => item.heading), ["本卦卦辞（贞）", "之卦卦辞（悔）"]);
  assert.deepEqual(result.judgmentTerms, ["吉", "亨", "不利", "貞"]);
  assert.match(result.plainJudgment, /有利有戒/u);
});

test("四动保留之卦两条不变爻及主次", () => {
  const result = buildPlainSummary(
    { movingLines: [1, 3, 4, 6] },
    tai,
    pi,
    selected(
      ["之卦二爻爻辞", "之卦五爻爻辞"],
      ["包承，小人吉，大人否亨。", "休否，大人吉，其亡其亡。"],
      [true, false],
    ),
  );

  assert.equal(result.focus.length, 2);
  assert.deepEqual(result.focus.map((item) => item.emphasized), [true, false]);
  assert.doesNotMatch(result.text, /为主/u);
});

test("六动按既定取辞结果总结，不自行删改应读项", () => {
  const qian = hexagram(1, "乾");
  const kun = hexagram(2, "坤");
  const result = buildPlainSummary(
    { movingLines: [1, 2, 3, 4, 5, 6] },
    qian,
    kun,
    selected(["本卦用九"], ["用九：見羣龍无首，吉。"], [true]),
  );

  assert.deepEqual(result.focus.map((item) => item.heading), ["本卦用九"]);
  assert.deepEqual(result.judgmentTerms, ["吉"]);
  assert.match(result.text, /主动进取，持续自强/u);
  assert.match(result.text, /顺势承载，厚重包容/u);
  assert.doesNotMatch(result.text, /一定|必然|将会/u);
});

test("零至六动的解析最后都有一句取自实际取辞项的直白结论", () => {
  const cases = [
    {
      label: "零动正面",
      movingLines: [],
      texts: ["小往大來，吉，亨。"],
      explanations: ["当前上下相通，条件顺畅，可以继续推进。"],
      conclusions: ["可以继续推进"],
    },
    {
      label: "一动警戒",
      movingLines: [3],
      texts: ["係遯，有疾厲，畜臣妾吉。"],
      explanations: ["受牵制时强行前进会有危险，应先停下来处理牵绊。"],
      conclusions: ["先停下来处理牵绊"],
    },
    {
      label: "二动利中有戒",
      movingLines: [2, 5],
      texts: ["包荒，得尚于中行，以光大也。", "貞吉，无悔，君子之光，有孚，吉。"],
      explanations: [
        "包容眼前不足有利，但做法必须合乎中道。",
        "守正诚信可以得到好结果，但不能因此放松谨慎。",
      ],
      conclusions: ["可以做，但做法必须合乎中道", "得到好结果也不能放松谨慎"],
    },
    {
      label: "三动",
      movingLines: [1, 3, 6],
      texts: ["小往大來，吉，亨。", "否之匪人，不利君子貞。"],
      explanations: ["眼下条件顺畅，可以推动事情。", "阻隔已经出现，不宜照原计划硬推。"],
      conclusions: ["眼下可以推动事情", "遇到阻隔不要硬推"],
    },
    {
      label: "四动",
      movingLines: [1, 3, 4, 6],
      texts: ["包承，小人吉，大人否亨。", "休否，大人吉，其亡其亡。"],
      explanations: ["先承接并稳住局面，不要急着扩大行动。", "闭塞正在缓解，但仍要时刻防止再度失守。"],
      conclusions: ["先稳住局面", "仍要防止再度失守"],
    },
    {
      label: "五动",
      movingLines: [1, 2, 3, 4, 6],
      texts: ["帝乙歸妹，以祉元吉。"],
      explanations: ["放低姿态并按合宜方式合作，能够获得好结果。"],
      conclusions: ["放低姿态合作会更顺利"],
    },
    {
      label: "六动",
      movingLines: [1, 2, 3, 4, 5, 6],
      texts: ["用九：見羣龍无首，吉。"],
      explanations: ["众人各尽其能而无人争强居首，事情便会顺利。"],
      conclusions: ["让众人各尽其能，不要争着当头"],
    },
  ];

  for (const entry of cases) {
    const chosen = selectedDirectly(
      entry.texts.map((text, index) => ({
        heading: `取辞项${index + 1}`,
        text,
        explanation: entry.explanations[index],
        conclusion: entry.conclusions[index],
      })),
    );
    const result = buildPlainSummary(
      { movingLines: entry.movingLines },
      tai,
      entry.movingLines.length === 0 ? tai : pi,
      chosen,
    );

    assert.match(result.directConclusion, /^直白说：.+。$/u, `${entry.label}缺少直白结论`);
    assert.equal(
      (result.directConclusion.match(/[。！？]/gu) ?? []).length,
      1,
      `${entry.label}的直白结论必须只有一句`,
    );
    for (const conclusion of entry.conclusions) {
      assert.ok(
        result.directConclusion.includes(conclusion),
        `${entry.label}没有采用实际取辞项“${conclusion}”`,
      );
    }
    assert.ok(result.text.endsWith(result.directConclusion), `${entry.label}的直白结论必须位于解析末尾`);
    assert.doesNotMatch(result.contextText, /直白说：/u, `${entry.label}的前置解析不能重复直白结论`);
    assert.doesNotMatch(
      result.directConclusion,
      /本卦为|主题是|原文直接判断词|原文判断偏正面|原文带有警戒|原文有利有戒|转向/u,
      `${entry.label}不能只复述卦名、主题、判断词或变化方向`,
    );
  }
});
