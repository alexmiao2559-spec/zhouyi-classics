import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { applyDirectConclusions } from "../app/direct-conclusions.js";
import { buildPlainSummary } from "../app/plain-summary.js";
import { selectReadings } from "../app/reading.js";

const zhouyiUrl = new URL("../app/data/zhouyi.json", import.meta.url);
const explanationsUrl = new URL("../app/data/classic-explanations.json", import.meta.url);
const conclusionsUrl = new URL("../app/data/direct-conclusions.json", import.meta.url);

async function readJson(url) {
  return JSON.parse(await readFile(url, "utf8"));
}

function selectedPassages(data) {
  return data.hexagrams.flatMap((hexagram) => [
    hexagram.judgment,
    ...hexagram.lines,
    ...hexagram.special_lines,
  ]);
}

function assertDirectSentence(value, originalText, plainExplanation, id) {
  assert.equal(typeof value, "string", `${id} 的直白结论不是字符串`);
  const text = value.trim();
  assert.equal(value, text, `${id} 的直白结论首尾有空白`);
  assert.ok(text.length >= 6, `${id} 的直白结论过短`);
  assert.doesNotMatch(text, /[\r\n]/u, `${id} 的直白结论不能分段`);
  assert.match(text, /[。！？]$/u, `${id} 的直白结论必须以句末标点结束`);
  assert.equal((text.match(/[。！？]/gu) ?? []).length, 1, `${id} 必须只有一句直白结论`);
  assert.notEqual(text, plainExplanation, `${id} 不能直接重复已有解释`);
  assert.notEqual(
    text.replace(/[\s，。！？；：“”‘’、]/gu, ""),
    String(originalText).replace(/[\s，。！？；：“”‘’、]/gu, ""),
    `${id} 的直白结论不能照抄古文`,
  );
  assert.doesNotMatch(
    text,
    /本卦为|主题是|原文(?:直接)?判断词|转向|这句话|此句|待核|暂无/u,
    `${id} 不能用主题、判断词、转向或占位话代替直白结论`,
  );
}

test("直白结论数据恰好覆盖六十四卦全部实际取辞项", async () => {
  const [zhouyi, explanations, conclusions] = await Promise.all([
    readJson(zhouyiUrl),
    readJson(explanationsUrl),
    readJson(conclusionsUrl),
  ]);

  assert.equal(conclusions.schema_version, 1);
  assert.ok(conclusions.passages && typeof conclusions.passages === "object");

  const passages = selectedPassages(zhouyi);
  assert.equal(passages.length, 450, "应覆盖64条卦辞、384条爻辞和用九用六共450条");
  const expectedIds = passages.map((passage) => passage.passage_id);
  assert.equal(new Set(expectedIds).size, 450, "全部实际取辞项必须有唯一键");
  assert.deepEqual(
    Object.keys(conclusions.passages).sort(),
    [...expectedIds].sort(),
    "直白结论必须恰好覆盖450条实际取辞项，不得混入彖传、象传或《考变占》规则",
  );

  for (const passage of passages) {
    assertDirectSentence(
      conclusions.passages[passage.passage_id],
      passage.original_text,
      explanations.passages[passage.passage_id],
      passage.passage_id,
    );
  }
});

test("六十四卦全部4096种动爻组合都能在解析末尾生成实际取辞结论", async () => {
  const [zhouyi, conclusions, rules] = await Promise.all([
    readJson(zhouyiUrl),
    readJson(conclusionsUrl),
    readJson(new URL("../app/data/dayan-reading-rules.json", import.meta.url)),
  ]);
  applyDirectConclusions(zhouyi, conclusions);
  const byBits = new Map(zhouyi.hexagrams.map((hexagram) => [hexagram.bitsBottomUp, hexagram]));
  const ruleByCount = new Map(rules.rules.map((rule) => [rule.moving_count, rule]));
  let checked = 0;

  for (const primary of zhouyi.hexagrams) {
    for (let mask = 0; mask < 64; mask += 1) {
      const movingLines = Array.from({ length: 6 }, (_, index) => index + 1)
        .filter((position) => (mask & (1 << (position - 1))) !== 0);
      const relatingBits = [...primary.bitsBottomUp]
        .map((bit, index) => ((mask & (1 << index)) !== 0 ? (bit === "1" ? "0" : "1") : bit))
        .join("");
      const relating = byBits.get(relatingBits);
      const cast = { movingLines };
      const selected = selectReadings(cast, primary, relating, ruleByCount.get(movingLines.length));
      const result = buildPlainSummary(cast, primary, relating, selected);

      assert.match(result.directConclusion, /^直白说：.+。$/u);
      assert.equal((result.directConclusion.match(/[。！？]/gu) ?? []).length, 1);
      assert.ok(result.text.endsWith(result.directConclusion));
      for (const item of selected.items) {
        const body = item.passage.direct_conclusion.replace(/[。！？]+$/u, "");
        assert.ok(result.directConclusion.includes(body), `${primary.name}卦 mask=${mask} 漏掉 ${item.key}`);
      }
      if (movingLines.length === 2 || movingLines.length === 4) {
        const emphasized = selected.items.find((item) => item.emphasized);
        const emphasizedBody = emphasized.passage.direct_conclusion.replace(/[。！？]+$/u, "");
        assert.ok(
          result.directConclusion.startsWith(`直白说：${emphasizedBody}`),
          `${primary.name}卦 mask=${mask} 没有把主项放在直白结论首位`,
        );
      }
      if (movingLines.length === 3) {
        const [current, changed] = selected.items.map((item) =>
          item.passage.direct_conclusion.replace(/[。！？]+$/u, ""));
        assert.equal(selected.items.some((item) => item.emphasized), false);
        assert.equal(
          result.directConclusion,
          `直白说：眼下看，${current}；变化之后，${changed}。`,
          `${primary.name}卦 mask=${mask} 不得擅定三动主次`,
        );
      }
      checked += 1;
    }
  }

  assert.equal(checked, 4096);
});

test("真实页面绑定时拒绝缺失、越界或套话式直白结论", async () => {
  const [zhouyi, conclusions] = await Promise.all([
    readJson(zhouyiUrl),
    readJson(conclusionsUrl),
  ]);
  const firstId = zhouyi.hexagrams[0].judgment.passage_id;

  const missing = structuredClone(conclusions);
  delete missing.passages[firstId];
  assert.throws(
    () => applyDirectConclusions(structuredClone(zhouyi), missing),
    /直白结论缺少1条/u,
  );

  const extra = structuredClone(conclusions);
  extra.passages["not-a-real-passage"] = "不要用无对应原文的结论。";
  assert.throws(
    () => applyDirectConclusions(structuredClone(zhouyi), extra),
    /无对应取辞项/u,
  );

  const boilerplate = structuredClone(conclusions);
  boilerplate.passages[firstId] = "本卦为乾卦，主题是主动进取。";
  assert.throws(
    () => applyDirectConclusions(structuredClone(zhouyi), boilerplate),
    /套话或宿命化措辞/u,
  );
});
