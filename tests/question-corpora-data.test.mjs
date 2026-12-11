import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const taixuan = JSON.parse(await readFile(new URL("../app/data/taixuan-corpus.json", import.meta.url), "utf8"));
const qianxu = JSON.parse(await readFile(new URL("../app/data/qianxu-corpus.json", import.meta.url), "utf8"));

test("《太玄》固定语料覆盖八十一首、七百二十九赞", () => {
  assert.equal(taixuan.heads.length, 81);
  assert.equal(taixuan.heads.reduce((sum, head) => sum + head.praises.length, 0), 729);
  assert.equal(new Set(taixuan.heads.map((head) => head.name)).size, 81);
  assert.equal(new Set(taixuan.heads.map((head) => Object.values(head.digits).join(""))).size, 81);
  assert.equal(taixuan.heads.filter((head) => head.praises.at(-1).label === "上九").length, 47);
  assert.equal(taixuan.heads.filter((head) => head.praises.at(-1).label === "次九").length, 34);

  for (const head of taixuan.heads) {
    assert.equal(head.praises.length, 9, `${head.name}首不是九赞`);
    assert.ok(head.statement && head.tetragram, `${head.name}首缺少首辞或首画`);
    for (const praise of head.praises) {
      assert.ok(praise.original && praise.measure && praise.source, `${head.name}首第${praise.number}赞不完整`);
      assert.doesNotMatch(`${praise.original}${praise.measure}`, /待核|待接入/u);
    }
  }
});

test("《太玄》侧曰异文不会吞掉礼首次二测辞", () => {
  const praise = taixuan.heads.find((head) => head.name === "禮").praises[1];
  assert.equal(praise.original, "目穆穆。足肅肅。乃貫以棘。");
  assert.equal(praise.measure, "穆穆肅肅。敬出心也。");
  assert.equal(praise.measureMarkerPresent, true);
});

test("《太玄》四位与赞位固定样例可复核", () => {
  const head = taixuan.heads.find((entry) => Object.values(entry.digits).join("") === "1231");
  assert.equal(head.name, "交");
  assert.equal(head.praises[5].number, 6);
  assert.match(head.praises[5].original, /大圈閎閎/u);
});

test("《潜虚》固定语料覆盖五十五名、五十二可占名和二百六十变位", () => {
  assert.equal(qianxu.names.length, 55);
  assert.deepEqual(qianxu.names.slice(0, 5).map((entry) => entry.name), ["元", "裒", "齊", "散", "餘"]);
  assert.deepEqual(qianxu.names.slice(-5).map((entry) => entry.name), ["興", "痡", "泯", "造", "隆"]);
  assert.deepEqual(qianxu.names.filter((entry) => !entry.divinable).map((entry) => entry.name), ["元", "齊", "餘"]);
  assert.equal(qianxu.names.filter((entry) => entry.divinable).length, 52);
  assert.equal(qianxu.names.filter((entry) => entry.divinable).reduce(
    (sum, entry) => sum + entry.variants.filter((variant) => variant.divinable).length,
    0,
  ), 260);

  const inverse = { 吉: "凶", 臧: "否", 平: "平", 否: "臧", 凶: "吉" };
  for (const entry of qianxu.names.filter((item) => item.divinable)) {
    const usable = entry.variants.filter((variant) => variant.divinable);
    assert.deepEqual(usable.map((variant) => variant.position), [2, 3, 4, 5, 6], `${entry.name}可占变位不对`);
    assert.deepEqual(new Set(usable.map((variant) => variant.visible)), new Set(["吉", "臧", "平", "否", "凶"]));
    for (const variant of usable) {
      assert.equal(variant.hidden, inverse[variant.visible], `${entry.name}${variant.label}变幽显不相反`);
      assert.ok(variant.original && variant.explanation && variant.source, `${entry.name}${variant.label}变不完整`);
    }
  }
});

test("《潜虚》补齐的末六名与三项不变名都有固定原文", () => {
  for (const name of ["興", "痡", "泯", "造", "隆", "散", "元", "齊", "餘"]) {
    const entry = qianxu.names.find((item) => item.name === name);
    assert.ok(entry.definition, `${name}缺少名义`);
    assert.ok(entry.variants.every((variant) => variant.original && variant.explanation), `${name}原文不完整`);
  }
  const long = qianxu.names.find((entry) => entry.name === "隆");
  assert.equal(long.variants[1].original, "百體四支勿𡑭勿虧守之以祗");
  assert.equal(long.variants[1].explanation, "體支已完勿增損也善守其成惟能謹也");
  assert.equal(qianxu.supplementSource.title, "《潜虚述义》卷三");
});

test("《潜虚述义》卷三正文、校记和影印校字保持分层", () => {
  const byName = (name) => qianxu.names.find((entry) => entry.name === name);
  const variant = (name, label) => byName(name).variants.find((entry) => entry.label === label);

  const xingFive = variant("興", "五");
  assert.equal(xingFive.original, "錙有枿裁或爲棟材熒出於灰可以焚萊");
  assert.deepEqual(xingFive.collationNotes, ["裁當作裁"]);
  assert.doesNotMatch(xingFive.original, /當作/u);

  assert.equal(variant("散", "初").original, "敝弓之弨益漆與膠");
  assert.equal(variant("散", "五").original, "雰闇而星癰潰而平盜棄其兵");
  assert.equal(byName("餘").variants[0].explanation, "堯舜周孔垂世無窮也");
  assert.doesNotMatch(
    qianxu.names.flatMap((entry) => [entry.definition, ...entry.variants.flatMap((item) => [item.original, item.explanation])]).join("\n"),
    /述義卷三|校刊|覆校/u,
  );

  assert.equal(qianxu.scanEvidence.fileSha1, "c43490393ed92154a2ea5a32eea94160ab631909");
  assert.deepEqual(qianxu.scanEvidence.verifiedPages, {
    "興五正文及校记": 144,
    "散初": 151,
    "散五": 152,
    "餘述义": 153,
  });
  assert.match(qianxu.transmissionNote, /後出傳本/u);
  assert.match(qianxu.transmissionNote, /不視為司馬光已完成定稿/u);
});

test("《潜虚》每段运行时出处只显示书名、卷名、名和变位", () => {
  const supplementalNames = new Set(["興", "痡", "泯", "造", "隆", "散", "餘", "齊"]);
  for (const entry of qianxu.names) {
    const expectedBook = supplementalNames.has(entry.name) ? "《潜虚述义》卷三" : "《潜虚》";
    assert.equal(entry.definitionSource, `${expectedBook}“${entry.name}”`);
    assert.doesNotMatch(entry.definitionSource, /四库|傳本|传本|补录|固定页|校勘/u);
    for (const item of entry.variants) {
      assert.ok(item.source?.startsWith(`${expectedBook}“${entry.name}”`), `${entry.name}${item.label}出处错误`);
      assert.doesNotMatch(item.source, /四库|傳本|传本|补录|固定页|校勘/u);
    }
  }
});
