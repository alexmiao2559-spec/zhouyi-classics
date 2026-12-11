import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { getMethodById, METHOD_GROUPS, METHODS } from "../app/methods.js";

test("首页登记26个可实施玩法，并分为六类", () => {
  assert.equal(METHOD_GROUPS.length, 6);
  assert.equal(METHODS.length, 26);
  assert.equal(new Set(METHODS.map((method) => method.id)).size, 26);
  assert.deepEqual(
    METHODS.map((method) => method.code).sort(),
    Array.from({ length: 26 }, (_, index) => `P${String(index + 1).padStart(2, "0")}`),
  );

  const groupIds = new Set(METHOD_GROUPS.map((group) => group.id));
  for (const method of METHODS) assert.ok(groupIds.has(method.group), `${method.name} 缺少有效分类`);
});

test("二十六个入口均已完成，周易和梅花保留各自起卦流程", () => {
  const ready = METHODS.filter((method) => method.ready);
  assert.equal(ready.length, 26);
  assert.equal(getMethodById("zhouyi-dayan")?.name, "周易·大衍筮法");
  assert.equal(getMethodById("meihua")?.workspace, "meihua");
  assert.equal(getMethodById("not-found"), null);
});

test("P10 入口只显示《潜虚》筮法和所据书目", () => {
  const qianxu = getMethodById("qianxu");
  assert.equal(qianxu.name, "《潜虚》筮法");
  assert.equal(qianxu.source, "《潜虚》；《潜虚述义》卷三");
  assert.doesNotMatch(`${qianxu.name}${qianxu.summary}${qianxu.source}`, /四库|傳本|传本|补录|固定页|校勘/u);
});

test("各玩法都有独立输入字段和古籍依据", () => {
  for (const method of METHODS) {
    assert.ok(method.name);
    assert.ok(method.summary);
    assert.ok(method.source);
    assert.match(method.sourceUrl, /^https:\/\//u);
    assert.ok(Array.isArray(method.fields));
    if (!method.workspace) assert.ok(method.fields.length > 0, `${method.name} 缺少独立输入字段`);

    const fieldIds = method.fields.map((field) => field.id);
    assert.equal(new Set(fieldIds).size, fieldIds.length, `${method.name} 的输入字段重名`);
    for (const field of method.fields.filter((item) => item.when)) {
      const controller = method.fields.find((item) => item.id === field.when.field);
      assert.equal(controller?.type, "select", `${method.name} 的条件字段缺少选择器`);
      assert.ok(controller.options.includes(field.when.value), `${method.name} 的条件值无对应选项`);
    }
  }
});

test("子平、紫微、占察木轮和协纪十二建保留各自必要输入", () => {
  const ziping = getMethodById("ziping");
  const ziwei = getMethodById("ziwei");
  const zhancha = getMethodById("zhancha");
  const xieji = getMethodById("xieji");

  for (const id of ["birth-date", "birth-time", "birth-place", "timezone", "solar-time", "sex"]) {
    assert.ok(ziping.fields.some((field) => field.id === id), `子平四柱缺少：${id}`);
  }
  assert.deepEqual(ziwei.fields.map((field) => field.id), ["birth-date", "birth-time"]);
  for (const id of ["preparation", "wheel-group", "first-group-record", "selected-karma", "mode", "wheel-record"]) {
    assert.ok(zhancha.fields.some((field) => field.id === id), `占察木轮缺少：${id}`);
  }
  assert.equal(zhancha.fields.find((field) => field.id === "first-group-record").when?.value, "第二组三轮：身口意业的久近与强弱");
  assert.equal(zhancha.fields.find((field) => field.id === "selected-karma").when?.value, "第二组三轮：身口意业的久近与强弱");
  for (const id of ["date-start", "date-end"]) {
    assert.ok(xieji.fields.some((field) => field.id === id), `协纪择日缺少：${id}`);
  }
  for (const id of ["event", "people", "building", "place"]) {
    assert.equal(xieji.fields.some((field) => field.id === id), false, `月建十二神不应显示未参与运算的字段：${id}`);
  }
  assert.equal(getMethodById("zhouyi-dayan").summary, "本卦、动爻、之卦与古籍解释。");
});

test("P06/P07/P08/P18-P25 的入口字段与实际算法一致", () => {
  const ids = (methodId) => getMethodById(methodId).fields.map((field) => field.id);
  assert.deepEqual(ids("qimen"), ["cast-time"]);
  assert.deepEqual(ids("daliuren"), ["cast-time"]);
  assert.deepEqual(ids("taiyi"), ["year"]);
  assert.deepEqual(ids("xieji"), ["date-start", "date-end"]);
  assert.deepEqual(ids("zhaijing"), ["facing"]);
  assert.equal(getMethodById("zhaijing").name, "《宅经》坐向阴阳");
  assert.deepEqual(ids("bazhai"), ["facing", "door"]);
  assert.equal(getMethodById("bazhai").summary, "按宅卦与门位查对应游年。");
  assert.equal(getMethodById("physiognomy").source, "《麻衣神相》卷一");

  const character = getMethodById("character");
  assert.equal(character.name, "测字·固定字例");
  const characterField = character.fields.find((field) => field.id === "character");
  assert.equal(characterField.type, "select");
  assert.deepEqual(characterField.options, ["日", "月", "合", "田", "王", "里", "宽", "先", "哉", "天", "地", "人", "金", "木", "水", "火", "土"]);

  const dream = getMethodById("dream");
  assert.equal(dream.source, "《周公解梦》");
  assert.equal(dream.fields.find((field) => field.id === "date").label, "公历做梦日期（仅记录）");

  const landform = getMethodById("landform");
  assert.deepEqual(ids("landform"), ["features"]);
  assert.doesNotMatch(landform.summary, /向/u);
  assert.deepEqual(
    getMethodById("omens").fields.map((field) => [field.id, field.label]),
    [["phenomenon", "观察现象"], ["datetime", "公历观测时间（仅记录）"], ["place", "观测地点（仅记录）"]],
  );
});

test("首页上方是统一占问框，下方是玩法按钮和独立工作区", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const questionIndex = html.indexOf('id="question"');
  const catalogIndex = html.indexOf('id="method-groups"');
  const workspaceIndex = html.indexOf('id="method-workspace"');
  const meihuaIndex = html.indexOf('id="meihua-workspace"');
  const dayanIndex = html.indexOf('id="dayan-workspace"');

  assert.ok(questionIndex >= 0);
  assert.ok(catalogIndex > questionIndex);
  assert.ok(workspaceIndex > catalogIndex);
  assert.ok(meihuaIndex > workspaceIndex);
  assert.ok(dayanIndex > meihuaIndex);
  assert.ok(html.includes('src="./hub.js"'));
  assert.ok(html.includes('src="./ui.js"'));
  for (const id of [
    "method-workspace-form",
    "method-workspace-start",
    "method-animation",
    "method-results",
    "method-passages",
    "method-analysis",
  ]) assert.ok(html.includes(`id="${id}"`), `通用工作区缺少：${id}`);
});

test("入口控制按玩法生成不同字段，并保留周易现有工作区", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const hub = await readFile(new URL("../app/hub.js", import.meta.url), "utf8");
  assert.match(hub, /method\.fields\.map/u);
  assert.match(hub, /runClassicalMethod/u);
  assert.match(hub, /animateAndRender/u);
  assert.match(hub, /renderClassicalResult/u);
  assert.match(hub, /definition\.type === "select"/u);
  assert.match(hub, /definition\.type === "textarea"/u);
  assert.match(hub, /bindConditionalFields/u);
  assert.match(hub, /dom\.dayanWorkspace\.hidden = false/u);
  assert.match(hub, /dom\.meihuaWorkspace\.hidden = false/u);
  assert.match(hub, /workspaceId\(method\)/u);
  assert.match(hub, /method\.workspace === "meihua"/u);
  assert.match(hub, /aria-controls/u);
  assert.match(hub, /aria-expanded/u);
  assert.match(hub, /selectedButton\?\.focus/u);
  assert.doesNotMatch(hub, /innerHTML/u);

  const ids = [...html.matchAll(/\bid="([^"]+)"/gu)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "首页不能出现重复 id");

  const queriedIds = [...hub.matchAll(/document\.querySelector\("#([^"]+)"\)/gu)].map((match) => match[1]);
  for (const id of queriedIds) assert.ok(ids.includes(id), `入口控制缺少页面节点：${id}`);
});
