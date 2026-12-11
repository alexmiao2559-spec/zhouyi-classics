import assert from "node:assert/strict";
import test from "node:test";

import { CHART_PLACE_REFERENCE_ENGINES } from "../app/engines/charts-place-reference.js";

const EXPECTED_IDS = [
  "qimen",
  "daliuren",
  "taiyi",
  "xieji",
  "zhaijing",
  "bazhai",
  "physiognomy",
  "character",
  "dream",
  "landform",
  "omens",
];

const INPUTS = {
  qimen: { "cast-time": "2026-08-25T10:30", question: "这件事下一步怎么走" },
  daliuren: { "cast-time": "2026-08-25T10:30", question: "今天先做什么" },
  taiyi: { year: "2026", question: "今年的总体位置" },
  xieji: {
    "date-start": "2026-08-25",
    "date-end": "2026-08-27",
  },
  zhaijing: { facing: "坐北向南" },
  bazhai: { facing: "坐北向南", door: "南" },
  physiognomy: { mode: "面相", features: "额广、眉长、目正" },
  character: { character: "日", context: "问工作进展" },
  dream: { dream: "梦见乘船过江", date: "2026-08-25" },
  landform: { features: "前有水，后有山，左右有护砂" },
  omens: { phenomenon: "夜见月晕", datetime: "2026-08-25T22:00", place: "北京" },
};

function assertCompleteOutput(methodId, output) {
  assert.equal(output instanceof Promise, false, `${methodId} 必须同步返回`);
  assert.ok(output && typeof output === "object", `${methodId} 没有返回对象`);
  assert.ok(output.stages.length >= 3, `${methodId} 缺少过程动画步骤`);
  for (const stage of output.stages) {
    assert.ok(stage.title?.trim(), `${methodId} 的步骤标题为空`);
    assert.ok(stage.detail?.trim(), `${methodId} 的步骤内容为空`);
  }
  assert.ok(output.result.title?.trim(), `${methodId} 的结果标题为空`);
  assert.ok(output.result.subtitle?.trim(), `${methodId} 的结果副标题为空`);
  assert.ok(output.result.items.length >= 2, `${methodId} 的结果条目不足`);
  for (const item of output.result.items) {
    assert.ok(item.label?.trim(), `${methodId} 的条目标签为空`);
    assert.ok(String(item.value).trim(), `${methodId} 的条目内容为空`);
    if ("detail" in item) assert.ok(item.detail?.trim(), `${methodId} 的条目说明为空`);
  }
  assert.ok(output.passages.length >= 1, `${methodId} 缺少古籍原文`);
  for (const passage of output.passages) {
    assert.ok(passage.title?.trim(), `${methodId} 的古文标题为空`);
    assert.ok(passage.original?.trim(), `${methodId} 的古文为空`);
    assert.ok(passage.explanation?.trim(), `${methodId} 的古文解释为空`);
    assert.ok(passage.source?.trim(), `${methodId} 的出处为空`);
    assert.doesNotMatch(passage.source, /https?:|維基|维基|版本|校勘|哈希|修订/u);
  }
  assert.ok(output.analysis.paragraphs.length >= 1, `${methodId} 缺少解析`);
  for (const paragraph of output.analysis.paragraphs) {
    assert.ok(paragraph.title?.trim(), `${methodId} 的解析标题为空`);
    assert.ok(paragraph.text?.trim(), `${methodId} 的解析内容为空`);
  }
  assert.ok(output.analysis.direct?.trim(), `${methodId} 缺少直白结论`);
  assert.doesNotMatch(output.analysis.direct, /\d+(?:\.\d+)?分|注定|宿命|一生命定/u);
}

test("P06/P07/P08/P18-P25 都导出统一的同步 run 接口", () => {
  assert.deepEqual(Object.keys(CHART_PLACE_REFERENCE_ENGINES).sort(), EXPECTED_IDS.slice().sort());

  for (const methodId of EXPECTED_IDS) {
    assert.equal(typeof CHART_PLACE_REFERENCE_ENGINES[methodId]?.run, "function", `${methodId} 缺少 run`);
    const output = CHART_PLACE_REFERENCE_ENGINES[methodId].run(INPUTS[methodId], {
      random: () => 0.25,
      now: () => new Date("2026-08-25T10:30:00+08:00"),
    });
    assertCompleteOutput(methodId, output);
  }
});

test("三式分别明示一套古籍载法并排出真实核心盘", () => {
  const qimen = CHART_PLACE_REFERENCE_ENGINES.qimen.run(INPUTS.qimen);
  assert.match(qimen.result.subtitle, /节气三元地盘/u);
  assert.match(qimen.result.title, /地盘/u);
  assert.match(qimen.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /阴遁|阳遁/u);
  assert.match(qimen.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /坎一|坤二|离九/u);
  assert.doesNotMatch(qimen.result.subtitle, /九星|八门|八神|值符|值使/u);
  assert.match(qimen.analysis.direct, /不含超神、接气和置闰/u);
  assert.equal(qimen.result.items.some((item) => /地点|时地/u.test(item.label)), false);
  assert.doesNotMatch(JSON.stringify(qimen.result), /北京/u);
  const winterQimen = CHART_PLACE_REFERENCE_ENGINES.qimen.run({
    "cast-time": "2026-01-06T10:30",
    question: "冬日占问",
  });
  assert.doesNotMatch(winterQimen.passages.map((passage) => passage.explanation).join("\n"), /处暑/u);

  const daliuren = CHART_PLACE_REFERENCE_ENGINES.daliuren.run(INPUTS.daliuren);
  assert.match(daliuren.result.subtitle, /月将加时天盘/u);
  assert.match(daliuren.result.title, /天盘/u);
  assert.match(daliuren.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /巳将|巳时/u);
  assert.match(daliuren.analysis.direct, /伏吟/u);
  assert.doesNotMatch(daliuren.result.subtitle, /四课|三传|天将/u);
  assert.equal(daliuren.result.items.some((item) => /地点|时地/u.test(item.label)), false);
  assert.doesNotMatch(JSON.stringify(daliuren.result), /北京/u);

  const taiyi = CHART_PLACE_REFERENCE_ENGINES.taiyi.run(INPUTS.taiyi);
  assert.match(taiyi.result.subtitle, /岁计/u);
  assert.match(taiyi.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /积年|太乙所在/u);
  assert.doesNotMatch(taiyi.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /表单尺度|日计|所占时地|所占时刻|地点/u);
  assert.match(taiyi.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /所占年份2026年/u);
  assert.throws(
    () => CHART_PLACE_REFERENCE_ENGINES.taiyi.run({ datetime: "2026-08-25T10:30", place: "北京" }),
    /年份/u,
  );
});

test("协纪只跑十二建，宅经和八宅只按坐向核心", () => {
  const xieji = CHART_PLACE_REFERENCE_ENGINES.xieji.run(INPUTS.xieji);
  assert.match(xieji.result.subtitle, /十二建/u);
  assert.equal(xieji.result.items.length, 3);
  assert.equal(xieji.passages.every((passage) => passage.source.includes("《钦定协纪辨方书》卷四")), true);
  assert.doesNotMatch(JSON.stringify(xieji), /出行|生辰|房屋/u);
  assert.match(xieji.analysis.paragraphs.at(-1).text, /还须结合事项和其他神煞/u);

  const jieDay = CHART_PLACE_REFERENCE_ENGINES.xieji.run({
    "date-start": "2026-08-07",
    "date-end": "2026-08-07",
  });
  assert.equal(jieDay.result.items.length, 1);
  assert.match(jieDay.result.items[0].value, /、/u);
  assert.match(jieDay.result.items[0].detail, /交节双值/u);
  assert.match(jieDay.analysis.direct, /不能单独据此择日/u);

  const onlyCautious = CHART_PLACE_REFERENCE_ENGINES.xieji.run({
    "date-start": "2026-08-25",
    "date-end": "2026-08-25",
  });
  assert.match(onlyCautious.analysis.direct, /2026-08-25闭日属凶类/u);

  const zhaijing = CHART_PLACE_REFERENCE_ENGINES.zhaijing.run(INPUTS.zhaijing);
  assert.match(zhaijing.analysis.direct, /坎.*离|一阳一阴/u);
  assert.equal(zhaijing.result.items.length, 3);
  assert.doesNotMatch(JSON.stringify(zhaijing), /布局记录|二十四方位布局/u);

  const bazhai = CHART_PLACE_REFERENCE_ENGINES.bazhai.run(INPUTS.bazhai);
  assert.match(bazhai.analysis.direct, /坎宅.*南门.*延年/u);
  assert.equal(bazhai.result.items.length, 3);
  assert.doesNotMatch(JSON.stringify(bazhai), /出生日期|没有参与/u);
});

test("相法、测字、梦占、峦头和占候只命中固定词条", () => {
  const physiognomy = CHART_PLACE_REFERENCE_ENGINES.physiognomy.run(INPUTS.physiognomy);
  assert.equal(physiognomy.passages.length, 3);
  assert.match(physiognomy.analysis.direct, /额广.*眉长.*目正/u);
  for (const passage of physiognomy.passages) {
    assert.ok(
      physiognomy.analysis.direct.includes(passage.explanation.replace(/[。！？]$/u, "")),
      `${passage.title}的最后解析没有说出古文含义`,
    );
  }
  assert.equal(physiognomy.passages.every((passage) => passage.source.startsWith("《麻衣神相》")), true);
  const palm = CHART_PLACE_REFERENCE_ENGINES.physiognomy.run({ mode: "手相", features: "掌软" });
  assert.match(palm.passages[0].explanation, /掌软如绵.*掌红如血/u);
  assert.match(palm.analysis.direct, /掌软如绵.*掌红如血/u);
  assert.doesNotMatch(palm.analysis.direct, /掌软都命中/u);

  const character = CHART_PLACE_REFERENCE_ENGINES.character.run(INPUTS.character);
  assert.match(character.result.subtitle, /装头/u);
  assert.match(character.result.items.map((item) => `${item.label}${item.value}`).join("\n"), /日.*春.*皆.*百/u);
  const otherQuestion = CHART_PLACE_REFERENCE_ENGINES.character.run({ character: "日", context: "问婚姻" });
  assert.doesNotMatch(otherQuestion.analysis.direct, /工作/u);
  assert.throws(
    () => CHART_PLACE_REFERENCE_ENGINES.character.run({ character: "明", context: "问工作" }),
    /没有固定十法条目/u,
  );
  const tenMethodFixtures = {
    装头测法: "日",
    接脚测法: "合",
    穿心测法: "月",
    包笼测法: "里",
    破解测法: "田",
    添笔测法: "王",
    减笔测法: "寬",
    对关测法: "先",
    摘字测法: "哉",
    观梅测字: "天",
  };
  for (const [method, characterFixture] of Object.entries(tenMethodFixtures)) {
    const fixedEntry = CHART_PLACE_REFERENCE_ENGINES.character.run({ character: characterFixture, context: "核对固定条目" });
    assert.ok(fixedEntry.passages.some((passage) => passage.title === method), `${method}没有固定命中样例`);
  }
  for (const [characterFixture, expected] of [
    ["日", /装头.*春、皆、百/u],
    ["月", /穿心.*舟、用、冉、角/u],
    ["田", /装头.*留、富、当/u],
    ["王", /添笔.*玉、弄、全、旺/u],
    ["先", /牛头虎足.*生头死足/u],
  ]) {
    const fixedEntry = CHART_PLACE_REFERENCE_ENGINES.character.run({ character: characterFixture, context: "核对固定变字" });
    const passage = fixedEntry.passages[0];
    assert.match(passage.explanation, expected);
    assert.match(fixedEntry.analysis.direct, expected);
  }
  const observationalMeanings = {
    天: "所问之事目前还没有实在结果，但采取行动较为有利",
    地: "所问之事能够办成，只是进展较慢",
    人: "所问之事成败都有可能，保持真诚才能安稳",
    金: "金既是世间珍宝，也会成为人的负担，经过长久锤炼才会成为良材",
    木: "木在春季旺盛，到秋季转衰",
    水: "水不断流动，不停留在一处，唯独冬季不利",
    火: "火在白昼不显，夜晚照明有用；遇水转弱，得木则旺",
    土: "土是万物生长的根基，所问之事有基础，但进展迟缓，不能很快完成",
  };
  for (const [characterFixture, meaning] of Object.entries(observationalMeanings)) {
    const fixedEntry = CHART_PLACE_REFERENCE_ENGINES.character.run({ character: characterFixture, context: "核对观梅条" });
    const passage = fixedEntry.passages.find((entry) => entry.title === "观梅测字");
    assert.ok(passage, `${characterFixture}缺少观梅原文`);
    assert.equal(passage.explanation, `${meaning}。`);
    assert.match(fixedEntry.analysis.direct, new RegExp(meaning, "u"), `${characterFixture}的直白结论没有写出本次原文含义`);
  }

  const dream = CHART_PLACE_REFERENCE_ENGINES.dream.run(INPUTS.dream);
  assert.match(dream.passages[0].original, /乘船渡江河/u);
  assert.equal(dream.passages.every((passage) => passage.source.startsWith("《周公解梦》")), true);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: "梦见狗叫" }), /没有命中/u);
  const dogDream = CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: "梦见狗对着主人叫" });
  assert.equal(dogDream.passages.length, 1);
  assert.match(dogDream.passages[0].original, /犬吠主人/u);
  assert.equal(dogDream.passages[0].explanation, "古籍说，梦见狗对主人叫，是失财的不利梦象。");
  assert.match(dogDream.analysis.direct, /狗对主人叫.*失财的不利梦象/u);
  const dogAtPerson = CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: "梦见狗对陌生人叫" });
  assert.equal(dogAtPerson.passages[0].explanation, "古籍说，梦见狗对人叫，表示有鬼来求食。");
  assert.match(dogAtPerson.analysis.direct, /狗对人叫.*鬼来求食/u);
  const mixedDream = CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: "梦见乘船过江后落水没出来" });
  for (const passage of mixedDream.passages) {
    assert.ok(mixedDream.analysis.direct.includes(passage.explanation.replace(/[。！？]$/u, "")));
  }
  for (const [dreamText, expected] of [
    ["梦见乘船过江", /古籍直断为可得官/u],
    ["梦见大水澄清", /古籍判为大吉/u],
    ["梦见落水没出来", /古籍判为凶象/u],
    ["梦见黑烟", /古籍直断为主疾病/u],
    ["梦见龙在门前", /古籍直断为大吉昌/u],
  ]) {
    const fixedDream = CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: dreamText });
    assert.match(fixedDream.passages[0].explanation, expected);
    assert.match(fixedDream.analysis.direct, expected);
  }
  assert.ok(dogDream.result.items.some((entry) => entry.label === "做梦日期（仅记录）"));

  const landform = CHART_PLACE_REFERENCE_ENGINES.landform.run(INPUTS.landform);
  assert.ok(landform.passages.length >= 3);
  assert.match(landform.analysis.direct, /前水.*后山.*左右/u);
  assert.equal(landform.passages.every((passage) => passage.source.startsWith("《葬书》")), true);
  for (const passage of landform.passages) {
    assert.ok(landform.analysis.direct.includes(passage.explanation.replace(/[。！？]$/u, "")));
  }
  assert.doesNotMatch(JSON.stringify(landform), /户型图|现场图|坐向/u);
  const ignoredOrientation = CHART_PLACE_REFERENCE_ENGINES.landform.run({ features: "前有水", orientation: "不得回显此字段" });
  assert.doesNotMatch(JSON.stringify(ignoredOrientation), /不得回显此字段/u);
  const circlingLandform = CHART_PLACE_REFERENCE_ENGINES.landform.run({ features: "山来水回" });
  assert.match(circlingLandform.passages[0].explanation, /古籍直断为贵、寿、财/u);
  assert.match(circlingLandform.analysis.direct, /古籍直断为贵、寿、财/u);

  const omens = CHART_PLACE_REFERENCE_ENGINES.omens.run(INPUTS.omens);
  assert.match(omens.passages[0].original, /月傍有氣圓而周匝/u);
  assert.match(omens.analysis.direct, /月晕/u);
  for (const passage of omens.passages) {
    assert.ok(omens.analysis.direct.includes(passage.explanation.replace(/[。！？]$/u, "")));
  }
  assert.match(omens.passages[1].explanation, /臣下专权/u);
  assert.match(omens.analysis.direct, /臣下专权/u);
  assert.ok(omens.result.items.some((item) => item.label === "观测记录（不参与匹配）"));
  assert.throws(
    () => CHART_PLACE_REFERENCE_ENGINES.omens.run({ phenomenon: "看见一颗流星", datetime: "2026-08-25T22:00", place: "北京" }),
    /没有命中/u,
  );
  const meteorShower = CHART_PLACE_REFERENCE_ENGINES.omens.run({ phenomenon: "群星坠落如雨", datetime: "2026-08-25T22:00", place: "北京" });
  assert.match(meteorShower.passages[0].original, /星隕如雨/u);
  const rainbow = CHART_PLACE_REFERENCE_ENGINES.omens.run({ phenomenon: "看见彩虹", datetime: "2026-08-25T18:00", place: "北京" });
  assert.match(rainbow.passages[1].explanation, /雨后见虹则转晴，旱时见虹则将雨/u);
  assert.match(rainbow.analysis.direct, /雨后见虹则转晴，旱时见虹则将雨/u);
});

test("输入不足、未经确认或无固定词条时给可操作错误", () => {
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.qimen.run({ place: "北京" }), /填写.*时刻/u);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.xieji.run({ place: "北京" }), /起始日期.*结束日期/u);
  assert.doesNotThrow(() => CHART_PLACE_REFERENCE_ENGINES.xieji.run({ "date-start": "2026-08-25", "date-end": "2026-08-27" }));
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.zhaijing.run({ facing: "不知道" }), /坐向.*例如/u);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.zhaijing.run({ facing: "坐北向东" }), /相对/u);
  assert.throws(
    () => CHART_PLACE_REFERENCE_ENGINES.physiognomy.run({ mode: "面相", features: "照片里看起来额广" }),
    /已确认.*不要填写照片/u,
  );
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.character.run({ character: "鑫", context: "问工作" }), /没有固定十法条目.*固定字例/u);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.dream.run({ dream: "梦见一团说不清的东西" }), /没有命中.*请补充/u);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.landform.run({ features: "环境不错" }), /没有命中.*请填写/u);
  assert.throws(() => CHART_PLACE_REFERENCE_ENGINES.omens.run({ phenomenon: "有一点奇怪", datetime: "2026-08-25T22:00", place: "北京" }), /没有命中.*可填写/u);
  assert.throws(
    () => CHART_PLACE_REFERENCE_ENGINES.omens.run({ phenomenon: "照片里好像是月晕", datetime: "2026-08-25T22:00", place: "北京" }),
    /实际确认.*不要填写照片/u,
  );
});
