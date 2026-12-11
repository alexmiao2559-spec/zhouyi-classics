import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const zhouyiUrl = new URL("../app/data/zhouyi.json", import.meta.url);
const readingRulesUrl = new URL("../app/data/dayan-reading-rules.json", import.meta.url);
const explanationsUrl = new URL("../app/data/classic-explanations.json", import.meta.url);
const explanationModuleUrl = new URL("../app/classic-explanations.js", import.meta.url);

async function readJson(url) {
  return JSON.parse(await readFile(url, "utf8"));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function zhouyiPassages(data) {
  return data.hexagrams.flatMap((hexagram) => [
    hexagram.judgment,
    hexagram.tuan,
    hexagram.great_image,
    ...hexagram.lines.flatMap((line) => [line, line.line_image]),
    ...hexagram.special_lines.flatMap((line) => [line, line.line_image]),
  ]);
}

function readingRuleExplanationId(rule) {
  return `yixue-qimeng-tongshi.kaobian-zhan.moving-count-${rule.moving_count}`;
}

function assertOneSentence(explanation, originalText, id) {
  assert.equal(typeof explanation, "string", `${id} 的解释不是字符串`);
  const text = explanation.trim();
  assert.equal(explanation, text, `${id} 的解释首尾有空白`);
  assert.ok(text.length >= 8, `${id} 的解释过短`);
  assert.doesNotMatch(text, /[\r\n]/u, `${id} 的解释不能分段`);
  assert.match(text, /[。！？]$/u, `${id} 的解释必须以句末标点结束`);
  assert.equal(
    (text.match(/[。！？]/gu) ?? []).length,
    1,
    `${id} 必须只有一句解释`,
  );
  assert.notEqual(
    text.replace(/[\s，。！？；：“”‘’、]/gu, ""),
    String(originalText).replace(/[\s，。！？；：“”‘’、]/gu, ""),
    `${id} 的解释不能照抄古文`,
  );
  assert.doesNotMatch(
    text,
    /^(?:这句话|此句)(?:就是|只是)?(?:说明|解释)|待核|暂无解释/u,
    `${id} 不能使用空泛占位解释`,
  );
}

test("所有《周易》和《考变占》古文都有一条对应解释", async () => {
  const [zhouyi, readingRules, explanations, module] = await Promise.all([
    readJson(zhouyiUrl),
    readJson(readingRulesUrl),
    readJson(explanationsUrl),
    import(explanationModuleUrl),
  ]);

  assert.equal(explanations.schema_version, 1);
  assert.ok(explanations.passages && typeof explanations.passages === "object");
  assert.equal(typeof module.applyClassicExplanations, "function");

  const passages = zhouyiPassages(zhouyi);
  assert.equal(passages.length, 964, "《周易》应覆盖卦辞、爻辞、彖传和大小象共964条");
  assert.equal(readingRules.rules.length, 7, "《考变占》应覆盖零至六动爻七条规则");

  const expectedIds = [
    ...passages.map((passage) => passage.passage_id),
    ...readingRules.rules.map(readingRuleExplanationId),
  ];
  assert.equal(new Set(expectedIds).size, 971, "每段古文必须有唯一的解释键");
  assert.deepEqual(
    Object.keys(explanations.passages).sort(),
    [...expectedIds].sort(),
    "解释数据必须恰好覆盖全部971段古文",
  );

  const zhouyiWithExplanations = clone(zhouyi);
  const rulesWithExplanations = clone(readingRules);
  module.applyClassicExplanations(
    zhouyiWithExplanations,
    rulesWithExplanations,
    clone(explanations),
  );

  for (const passage of zhouyiPassages(zhouyiWithExplanations)) {
    assertOneSentence(passage.plain_explanation, passage.original_text, passage.passage_id);
    assert.equal(
      passage.plain_explanation,
      explanations.passages[passage.passage_id],
      `${passage.passage_id} 没有写入对应解释`,
    );
  }
  for (const rule of rulesWithExplanations.rules) {
    const id = readingRuleExplanationId(rule);
    assertOneSentence(rule.plain_explanation, rule.original_text, id);
    assert.equal(rule.plain_explanation, explanations.passages[id], `${id} 没有写入对应解释`);
  }
});

test("解释数据缺少任一古文时必须拒绝载入", async () => {
  const [zhouyi, readingRules, explanations, module] = await Promise.all([
    readJson(zhouyiUrl),
    readJson(readingRulesUrl),
    readJson(explanationsUrl),
    import(explanationModuleUrl),
  ]);
  const missingId = zhouyi.hexagrams[0].judgment.passage_id;
  delete explanations.passages[missingId];

  await assert.rejects(
    async () => module.applyClassicExplanations(zhouyi, readingRules, explanations),
    /缺少.*解释|解释.*缺少/u,
  );
});

test("页面统一在每段古文后紧跟解释", async () => {
  const [html, ui, meihuaUi, styles] = await Promise.all([
    readFile(new URL("../app/index.html", import.meta.url), "utf8"),
    readFile(new URL("../app/ui.js", import.meta.url), "utf8"),
    readFile(new URL("../app/meihua-ui.js", import.meta.url), "utf8"),
    readFile(new URL("../app/styles.css", import.meta.url), "utf8"),
  ]);
  const start = ui.indexOf("function renderClassicPassage");
  const end = ui.indexOf("function renderSource", start);
  assert.ok(start >= 0 && end > start, "页面缺少统一古文渲染函数");
  const renderBody = ui.slice(start, end);

  assert.match(renderBody, /plain_explanation/u, "统一渲染函数必须读取对应解释");
  assert.match(renderBody, /classic-plain-explanation/u, "解释必须有统一样式类");
  assert.match(
    renderBody,
    /insertAdjacentElement\(\s*["']afterend["']|\.after\s*\(/u,
    "解释必须紧跟在古文块之后",
  );
  assert.match(styles, /\.classic-plain-explanation\b/u, "解释必须有可见样式");
  assert.match(
    ui,
    /renderClassicPassage\(dom\.readingRuleOriginal,\s*rule\)/u,
    "《考变占》原文也必须走统一古文渲染",
  );
  assert.doesNotMatch(
    ui,
    /dom\.readingRuleOriginal\.textContent\s*=\s*rule\.original_text/u,
    "《考变占》原文不得绕过统一解释渲染",
  );

  const dynamicQuotes = [...ui.matchAll(/quote\.className\s*=\s*["']classic-text["']/gu)].length;
  const dynamicRenders = [...ui.matchAll(/renderClassicPassage\(quote,\s*/gu)].length;
  assert.equal(dynamicRenders, dynamicQuotes, "每个动态古文块都必须走统一解释渲染");
  const staticQuotes = [...html.matchAll(/<blockquote\b[^>]*id=["']([^"']+)["'][^>]*class=["'][^"']*classic-text/gu)];
  assert.equal(staticQuotes.length, 15, "周易三处和梅花十二处古文块必须全部保留");

  const meihuaQuoteIds = staticQuotes.map((match) => match[1]).filter((id) => id.startsWith("meihua-"));
  assert.equal(meihuaQuoteIds.length, 12, "梅花结果必须有十二处古文块");
  for (const quoteId of meihuaQuoteIds) {
    const explanationId = quoteId.replace(/-original$/u, "-explanation");
    const quoteIndex = html.indexOf(`id="${quoteId}"`);
    const explanationIndex = html.indexOf(`id="${explanationId}"`, quoteIndex);
    const nextQuoteIndex = html.indexOf("<blockquote", quoteIndex + 1);
    assert.ok(explanationIndex > quoteIndex, `${quoteId} 下方缺少解释`);
    assert.ok(nextQuoteIndex < 0 || explanationIndex < nextQuoteIndex, `${quoteId} 的解释没有紧邻原文`);
  }
  assert.match(meihuaUi, /`解释：\$\{passage\.explanation\}`/u);
  assert.doesNotMatch(
    meihuaUi,
    /classicExplanations|directConclusions|renderZhouyiPassages/u,
    "年月日時先天起卦不得把《周易》爻辞及其现代结论纳入主解析",
  );
});
