import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { QUESTION_IMPLEMENT_ENGINES } from "../app/engines/question-implements.js";

const corpus = JSON.parse(await readFile(new URL("../app/data/lingqi-cases.json", import.meta.url), "utf8"));
const modern = JSON.parse(await readFile(new URL("../app/data/lingqi-modern-explanations.json", import.meta.url), "utf8"));

const normalize = (value) => String(value ?? "").replace(/[\s，。；：、“”‘’！？,.!?;:'"()（）]/gu, "");
const UNSUPPORTED_MODERN_ADVICE = /你|您|建议|应该|应当|务必|必须|保证|确保|一定会|必然会|注定|现实中|投资|就医|律师/u;
const GENERIC_META_TEXT = /大意是|这里说明|合看|判断的主体|原文所列|主题在|整体是|诗意落在|诗中只见|古注的结论只有|古注直接|被解释成/u;
const UNEXPLAINED_CLASSICAL_WORDING = /行人|捕亡|田蚕|阴私|无咎|官事|祈禳|玄灵|金精|地祇|阴人|阴小|螟蛉|萱堂|横愆|灾愆/u;

test("《灵棋经》125局逐局覆盖象曰、古注、占诗三段现代解释", () => {
  assert.equal(modern.schemaVersion, 1);
  assert.deepEqual(Object.keys(modern.cases), Array.from({ length: 125 }, (_, index) => String(index + 1)));

  const allExplanations = [];
  for (const entry of corpus.cases) {
    const explanation = modern.cases[String(entry.number)];
    assert.deepEqual(Object.keys(explanation), ["image", "commentary", "poem"], `第${entry.number}局字段不完整`);
    for (const field of ["image", "commentary", "poem"]) {
      const text = explanation[field]?.trim();
      assert.ok(text, `第${entry.number}局${field}没有现代解释`);
      assert.ok(normalize(text).length >= 8, `第${entry.number}局${field}解释过短`);
      assert.notEqual(normalize(text), normalize(entry[field]), `第${entry.number}局${field}仍在照抄古文`);
      assert.ok(!normalize(text).includes(normalize(entry[field])), `第${entry.number}局${field}把整段古文塞进了解释`);
      assert.doesNotMatch(text, /这段|这首诗|原文所列|判断的主体|合看|这里说明|大意是/u);
      assert.doesNotMatch(text, UNSUPPORTED_MODERN_ADVICE, `第${entry.number}局${field}加入现代建议或保证`);
      assert.doesNotMatch(text, GENERIC_META_TEXT, `第${entry.number}局${field}仍有通用说明模板`);
      assert.doesNotMatch(text, UNEXPLAINED_CLASSICAL_WORDING, `第${entry.number}局${field}留下未解释的旧词`);
      allExplanations.push(text);
    }
  }
  assert.equal(new Set(allExplanations).size, 375, "三百七十五段解释中存在重复模板");
});

test("《灵棋经》高风险旧词、主体、吉凶和时点保持现代解释后的原意", () => {
  assert.match(modern.cases["6"].image, /雄鸡.+雌鸡.+雄鸡/u);
  assert.doesNotMatch(modern.cases["6"].image, /雌鸡遇险呼救/u);
  assert.match(modern.cases["7"].image, /正月/u);
  assert.match(modern.cases["13"].image, /春天阳气回升/u);
  assert.match(modern.cases["32"].commentary, /古注把病占判为必死/u);
  assert.match(modern.cases["35"].image, /北斗七星/u);
  assert.match(modern.cases["53"].image, /四位法师、两位巫者/u);
  assert.match(modern.cases["59"].image, /掌管寿命的神.+命册.+扁鹊/u);
  assert.match(modern.cases["61"].commentary, /病占判为必死、战事判为必败/u);
  assert.match(modern.cases["68"].commentary, /风浪、水患和盗贼/u);
  assert.doesNotMatch(modern.cases["68"].commentary, /风水盗贼/u);
  assert.match(modern.cases["90"].poem, /兵马成群，惊醒/u);
  assert.doesNotMatch(modern.cases["90"].poem, /未惊动/u);
  assert.match(modern.cases["98"].image, /新婚妻子.+后嗣/u);
  assert.match(modern.cases["102"].poem, /中秋/u);
  assert.match(modern.cases["105"].image, /向东上泰山/u);
  assert.match(modern.cases["119"].commentary, /寅月即农历正月/u);
});

test("《灵棋经》125局三段解释进入结果，解析使用现代解释而不是未断句古文", () => {
  for (const entry of corpus.cases) {
    const explanation = modern.cases[String(entry.number)];
    const output = QUESTION_IMPLEMENT_ENGINES.lingqi.run(
      {
        question: "所问之事",
        mode: "录入实物结果",
        upper: entry.stateKey[0],
        middle: entry.stateKey[1],
        lower: entry.stateKey[2],
      },
      {},
    );

    assert.equal(output.passages.length, 3, `第${entry.number}局没有显示三段古文`);
    assert.deepEqual(output.passages.map((item) => item.original), [entry.image, entry.commentary, entry.poem]);
    assert.deepEqual(output.passages.map((item) => item.explanation), [explanation.image, explanation.commentary, explanation.poem]);
    for (const passage of output.passages) {
      assert.doesNotMatch(passage.source, /https?:|版本|哈希|校勘|修订|维基|固定|扫描|传本|清刊/u);
    }
    assert.ok(output.analysis.direct.includes(explanation.image), `第${entry.number}局解析没有使用现代解释`);
    assert.ok(!output.analysis.direct.includes(entry.image), `第${entry.number}局解析仍在输出未断句古文`);
  }
});
