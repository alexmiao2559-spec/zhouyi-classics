import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("P0 语料包含64卦和384条爻辞，并保留逐条出处", async () => {
  const raw = await readFile(new URL("../app/data/zhouyi.json", import.meta.url), "utf8");
  const data = JSON.parse(raw);

  assert.equal(data.hexagrams.length, 64);
  assert.deepEqual(
    data.hexagrams.map((item) => item.number).sort((a, b) => a - b),
    Array.from({ length: 64 }, (_, index) => index + 1),
  );
  assert.equal(new Set(data.hexagrams.map((item) => item.bitsBottomUp)).size, 64);

  let lineCount = 0;
  for (const hexagram of data.hexagrams) {
    assert.match(hexagram.bitsBottomUp, /^[01]{6}$/);
    assert.ok(hexagram.judgment.original_text);
    assert.ok(hexagram.judgment.source_url);
    assert.ok(hexagram.judgment.sha256);
    assert.ok(hexagram.judgment.review_status);
    assert.equal(hexagram.lines.length, 6);
    for (const line of hexagram.lines) {
      assert.ok(line.original_text);
      assert.ok(line.source_url);
      assert.ok(line.sha256);
      assert.ok(line.review_status);
      lineCount += 1;
    }
  }
  assert.equal(lineCount, 384);
});

test("P0 大衍起卦可由固定种子复现，并生成六爻三变日志", async () => {
  const { castHexagram } = await import(new URL("../app/dayan.js", import.meta.url));
  const first = castHexagram("codex-p0-fixed-seed");
  const second = castHexagram("codex-p0-fixed-seed");

  assert.deepEqual(first, second);
  assert.equal(first.lines.length, 6);
  assert.match(first.primaryBits, /^[01]{6}$/);
  assert.match(first.relatingBits, /^[01]{6}$/);
  assert.deepEqual(
    first.movingLines,
    first.lines.filter((line) => line.changing).map((line) => line.position),
  );

  for (const line of first.lines) {
    assert.ok([6, 7, 8, 9].includes(line.value));
    assert.equal(line.changes.length, 3);
  }
});

test("P0 页面提供起卦、动画、结果和简明出处", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");

  for (const phrase of ["开始亲手起卦", "本卦", "动爻", "之卦", "formatWorkTitle", "conciseLocation"]) {
    assert.ok(html.includes(phrase) || ui.includes(phrase), `页面缺少：${phrase}`);
  }
  assert.ok(ui.includes("changes"), "动画必须消费真实三变日志");
});

test("P0 默认让用户在叠放的蓍草束上完成十八次分蓍，并在末尾给出解析", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");

  for (const phrase of ["亲手分蓍", "叠成一束", "信手一分", "解析", "取辞规则"]) {
    assert.ok(html.includes(phrase) || ui.includes(phrase), `页面缺少：${phrase}`);
  }
  assert.ok(ui.includes("performChangeAt"), "页面必须按用户选择的分点生成每一变");
  assert.ok(ui.includes("splitPositionFromGesture"), "页面必须由用户在草束上的划动生成分点");
  assert.doesNotMatch(html, /type=["']range["']/u, "不得用能看出多寡的滑杆选分点");
});

test("P0 结果按动爻数量展示朱子取辞原文，出处只显示书名和篇章", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");

  for (const phrase of ["取辞依据", "formatWorkTitle", "conciseLocation"]) {
    assert.ok(html.includes(phrase) || ui.includes(phrase), `页面缺少：${phrase}`);
  }
  assert.ok(ui.includes("dayan-reading-rules.json"), "页面必须读取零至六动爻取辞规则");
  assert.ok(ui.includes("moving_count"), "页面必须按本次动爻数量选择规则");
  assert.doesNotMatch(`${html}\n${ui}`, /待影印本对页校勘|数字转录|查看完整出处|文件校验值/u);
});

test("P0 首页和结果不再显示用户删除的说明文字", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");
  const reading = await readFile(new URL("../app/reading.js", import.meta.url), "utf8");

  for (const phrase of [
    "亲手完成六爻十八次分蓍，再查看本卦",
    "开始后完成十八次“信手中分”",
    "隐藏叠放顺序共同定下分点",
    "版本信息",
    "待影印本对页校勘",
    "本栏只依固定修订古籍原文取辞",
    "以下主看结论、当前卦",
    "白话总结",
    "主看原文",
  ]) {
    assert.ok(!`${html}\n${ui}\n${reading}`.includes(phrase), `页面仍有已删除说明：${phrase}`);
  }
});

test("P0 解析位于结果末尾并说明取辞规则和对应原文", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");
  const summaryIndex = html.indexOf('class="panel reading-summary"');

  assert.ok(summaryIndex >= 0, "结果页末尾必须有解析");
  assert.match(html.slice(summaryIndex), /<\/section>\s*<\/section>\s*<\/main>/u);
  for (const phrase of ["解析", "取辞规则", "对应原文"]) {
    assert.ok(html.includes(phrase) || ui.includes(phrase), `解析缺少：${phrase}`);
  }
  assert.ok(ui.includes("buildPlainSummary"), "解析必须调用通俗解释模块");
});

test("P0 解析最后显示本次实际取辞项的一句直白结论", async () => {
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");
  const start = ui.indexOf("function renderSummary");
  const end = ui.indexOf("function renderSummaryFocus", start);
  assert.ok(start >= 0 && end > start, "页面缺少解析渲染函数");
  const renderBody = ui.slice(start, end);
  const correspondingOriginalIndex = renderBody.indexOf("fragment.append(focus)");
  const conclusionIndex = renderBody.indexOf("plainSummary.directConclusion");
  const replaceIndex = renderBody.indexOf("dom.summaryContent.replaceChildren(fragment)");

  assert.ok(ui.includes("direct-conclusions.json"), "页面必须载入450条直白结论数据");
  assert.ok(correspondingOriginalIndex >= 0, "解析必须先显示对应原文");
  assert.ok(
    conclusionIndex > correspondingOriginalIndex,
    "直白结论必须在对应原文之后，作为整个解析的最后一项",
  );
  assert.ok(replaceIndex > conclusionIndex, "直白结论必须加入 summary-content 后再完成渲染");
});

test("P0 演算期间只有忙碌状态函数可以重新启用起卦按钮", async () => {
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");
  const setBusyBody = ui.slice(ui.indexOf("function setBusy"), ui.indexOf("function setStatus"));
  const setStatusBody = ui.slice(ui.indexOf("function setStatus"), ui.indexOf("function reducedMotion"));

  assert.match(setBusyBody, /dom\.button\.disabled = busy \|\| !dataReady/u);
  assert.doesNotMatch(setStatusBody, /dom\.button\.disabled/u);
});

test("P0 切换或收起玩法会取消待分的蓍草手势并清空旧结果", async () => {
  const hub = await readFile(new URL("../app/hub.js", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");

  assert.match(hub, /document\.dispatchEvent\(new CustomEvent\("dayan:cancel"\)\)/u);
  assert.match(ui, /document\.addEventListener\("dayan:cancel", cancelDayanRun\)/u);

  const cancelStart = ui.indexOf("function cancelDayanRun");
  const cancelEnd = ui.indexOf("\nfunction ", cancelStart + 1);
  assert.ok(cancelStart >= 0 && cancelEnd > cancelStart, "页面缺少大衍取消函数");
  const cancelBody = ui.slice(cancelStart, cancelEnd);
  assert.match(cancelBody, /activeRun \+= 1/u);
  assert.match(cancelBody, /cancelPendingSplit\?\.\(\)/u);
  assert.match(cancelBody, /dom\.animation\.hidden = true/u);
  assert.match(cancelBody, /dom\.results\.hidden = true/u);
  assert.match(cancelBody, /setBusy\(false\)/u);

  assert.match(ui, /let cancelPendingSplit = null/u);
  assert.match(ui, /cancelPendingSplit = cancel/u);
  assert.match(ui, /if \(cancelPendingSplit === cancel\) cancelPendingSplit = null/u);
});

test("P0 取辞结果把经文与彖传、象传分层展示", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/ui.js", import.meta.url), "utf8");

  for (const phrase of ["古籍释义", "彖传", "象传"]) {
    assert.ok(html.includes(phrase) || ui.includes(phrase), `页面缺少：${phrase}`);
  }
});
