import assert from "node:assert/strict";
import test from "node:test";

import { CLASSICAL_ENGINES, runClassicalMethod } from "../app/classical-engines.js";
import { METHODS } from "../app/methods.js";

const CUSTOM_WORKSPACES = new Set(["dayan", "meihua"]);

const SAMPLE_INPUTS = {
  "najia-liuyao": { "input-mode": "逐爻录入", lines: "7 8 9 6 7 8", "cast-time": "2026-08-25T12:00" },
  xiaoliuren: { "cast-time": "2026-09-23T12:00" },
  jiaobei: { mode: "录入实物结果", result: "一俯一仰" },
  lingqian: { mode: "录入现实签号", number: "1" },
  ziping: { "birth-date": "1990-05-17", "birth-time": "10:30", "birth-place": "北京", timezone: "UTC+8", "solar-time": "使用标准时", sex: "男" },
  ziwei: { "birth-date": "1990-05-17", "birth-time": "10:30" },
  qizheng: { "birth-date": "1990-05-17", "birth-time": "10:30", "birth-place": "116.4,39.9" },
  yanqin: { "birth-date": "1990-05-17", "birth-time": "10:30" },
  qimen: { "cast-time": "2026-08-25T10:30" },
  daliuren: { "cast-time": "2026-08-25T10:30" },
  taiyi: { year: "2026" },
  taixuan: { mode: "录入六次余数", remainders: "7 8 9 7 8 9" },
  qianxu: { mode: "录入分策结果", record: "1 2 6" },
  lingqi: { mode: "录入实物结果", upper: "1", middle: "2", lower: "3" },
  zhancha: { preparation: "已完成礼敬、发愿、供养、称名千遍和祈请", "wheel-group": "第一组十轮：十善十恶", mode: "录入实物轮相", "wheel-record": "善 恶 空 善 恶 空 善 恶 空 善" },
  xieji: { "date-start": "2026-08-25", "date-end": "2026-08-27" },
  zhaijing: { facing: "坐北向南" },
  bazhai: { facing: "坐北向南", door: "南" },
  physiognomy: { mode: "面相", features: "额广 眉长 目正" },
  character: { character: "日", context: "问工作进展" },
  dream: { dream: "梦见乘船过江", date: "2026-08-25" },
  landform: { orientation: "坐北向南", features: "前有水，后有山，左右有护砂" },
  omens: { phenomenon: "夜见月晕", datetime: "2026-08-25T22:00", place: "北京" },
  "huangji-history": { year: "2026", level: "世" },
};

test("二十六个玩法全部可以启动", () => {
  assert.equal(METHODS.length, 26);
  assert.equal(METHODS.every((method) => method.ready === true), true);

  const genericMethods = METHODS.filter((method) => !CUSTOM_WORKSPACES.has(method.workspace));
  assert.equal(genericMethods.length, 24);
  assert.deepEqual(Object.keys(CLASSICAL_ENGINES).sort(), genericMethods.map((method) => method.id).sort());
});

test("二十四个通用玩法都有动画、结果、古文逐段解释和最后直白解析", () => {
  for (const [methodId, inputs] of Object.entries(SAMPLE_INPUTS)) {
    const output = runClassicalMethod(methodId, inputs, {
      random: () => 0.314159,
      now: () => new Date("2026-08-25T10:30:00+08:00"),
    });

    assert.ok(output.stages.length >= 3, `${methodId} 缺少真实过程步骤`);
    for (const stage of output.stages) {
      assert.ok(stage.title?.trim(), `${methodId} 的过程标题为空`);
      assert.ok(stage.detail?.trim(), `${methodId} 的过程内容为空`);
    }

    assert.ok(output.result.title?.trim(), `${methodId} 的结果标题为空`);
    assert.ok(output.result.subtitle?.trim(), `${methodId} 的结果摘要为空`);
    assert.ok(output.result.items.length >= 2, `${methodId} 的结果项目不足`);
    for (const item of output.result.items) {
      assert.ok(item.label?.trim() && String(item.value).trim(), `${methodId} 的结果项目为空`);
    }

    assert.ok(output.passages.length >= 1, `${methodId} 缺少古籍原文`);
    for (const passage of output.passages) {
      assert.ok(passage.title?.trim(), `${methodId} 的古文标题为空`);
      assert.ok(passage.original?.trim(), `${methodId} 的古文为空`);
      assert.ok(passage.explanation?.trim(), `${methodId} 的古文解释为空`);
      assert.ok(passage.source?.trim(), `${methodId} 的古文出处为空`);
      assert.doesNotMatch(passage.source, /https?:|版本|哈希|校勘|修订|维基|固定|扫描|传本|清刊/u);
    }

    assert.ok(output.analysis.paragraphs.length >= 1, `${methodId} 缺少解析`);
    assert.ok(output.analysis.direct?.trim(), `${methodId} 缺少最后直白结论`);
  }
});

test("不存在待接入、占位结果和用户已删除的说明文案", async () => {
  const sources = await Promise.all([
    import("node:fs/promises").then(({ readFile }) => readFile(new URL("../app/index.html", import.meta.url), "utf8")),
    import("node:fs/promises").then(({ readFile }) => readFile(new URL("../app/hub.js", import.meta.url), "utf8")),
    import("node:fs/promises").then(({ readFile }) => readFile(new URL("../app/methods.js", import.meta.url), "utf8")),
    import("node:fs/promises").then(({ readFile }) => readFile(new URL("../app/ui.js", import.meta.url), "utf8")),
  ]);
  const visible = sources.join("\n");
  for (const banned of [
    "待接入",
    "此玩法目前只可填写资料",
    "待影印本对页校勘",
    "待核原文",
    "主看原文",
    "白话总结",
    "当前古文为维基文库固定修订",
    "以下主看结论",
  ]) {
    assert.equal(visible.includes(banned), false, `仍包含禁用文案：${banned}`);
  }
});
