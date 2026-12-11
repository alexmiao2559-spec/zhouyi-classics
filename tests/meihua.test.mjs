import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  buildMeihuaAnalysis,
  castByLunarTime,
  relationAgainstBody,
  remainderNumber,
} from "../app/meihua.js";

test("年月日時起例复现卷一观梅占", () => {
  const cast = castByLunarTime({
    yearBranch: "辰",
    lunarMonth: 12,
    lunarDay: 17,
    hourBranch: "申",
  });

  assert.equal(cast.sums.upper, 34);
  assert.equal(cast.sums.total, 43);
  assert.equal(cast.upper.name, "兌");
  assert.equal(cast.lower.name, "離");
  assert.equal(cast.movingLine, 1);
  assert.equal(cast.primaryBits, "101110");
  assert.equal(cast.mutual.lower.name, "巽");
  assert.equal(cast.mutual.upper.name, "乾");
  assert.equal(cast.changed.lower.name, "艮");
  assert.equal(cast.changed.upper.name, "兌");
  assert.equal(cast.changed.bits, "001110");
  assert.equal(cast.body.name, "兌");
  assert.equal(cast.use.name, "離");
  assert.equal(cast.relations.use.kind, "other-controls-body");
  assert.equal(cast.relations.changed.kind, "other-generates-body");
});

test("除八、除六整除时分别取八和六", () => {
  assert.equal(remainderNumber(8, 8), 8);
  assert.equal(remainderNumber(16, 8), 8);
  assert.equal(remainderNumber(6, 6), 6);
  assert.equal(remainderNumber(18, 6), 6);
});

test("体用关系按五行生克判定", () => {
  assert.equal(relationAgainstBody("金", "土", "用").label, "用生體");
  assert.equal(relationAgainstBody("金", "火", "用").label, "用克體");
  assert.equal(relationAgainstBody("金", "水", "用").label, "體生用");
  assert.equal(relationAgainstBody("金", "木", "用").label, "體克用");
  assert.equal(relationAgainstBody("金", "金", "用").label, "體用比和");
});

test("体用解析同时说明当下、过程、结果和一句直白结论", () => {
  const cast = castByLunarTime({
    yearBranch: "辰",
    lunarMonth: 12,
    lunarDay: 17,
    hourBranch: "申",
  });
  const analysis = buildMeihuaAnalysis(cast, "general");

  assert.match(analysis.current, /用克體/u);
  assert.equal(analysis.middle.length, 2);
  assert.match(analysis.ending, /變卦生體/u);
  assert.match(analysis.sequence, /先难后易/u);
  assert.match(analysis.directConclusion, /^直白地说：/u);
  assert.equal("overallScore" in analysis, false, "古籍没有给体用生克设置分值，不得自行计分");
  assert.match(analysis.balance, /体互|用互|月令/u);
});

test("观梅原例按体互、用互生成作用链，不把巽木误算成直接助体", () => {
  const cast = castByLunarTime({ yearBranch: "辰", lunarMonth: 12, lunarDay: 17, hourBranch: "申" });
  const analysis = buildMeihuaAnalysis(cast, "general");

  assert.equal(cast.bodyMutual.name, "乾");
  assert.equal(cast.useMutual.name, "巽");
  assert.equal(cast.relations.bodyMutualToBody.label, "體與體互比和");
  assert.equal(cast.relations.useMutualToUse.label, "用互生用");
  assert.equal(cast.relations.useMutualToBody.label, "體克用互");
  assert.match(analysis.middle.join("；"), /巽木.*生.*離火|用互生用/u);
  assert.match(analysis.middle.join("；"), /用卦之势更强/u);
  assert.match(analysis.current, /用克體/u);
  assert.match(analysis.ending, /變卦生體/u);
});

test("用互同时保留对体卦的直接生克和对用卦的生助链", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "丑" });
  assert.equal(cast.body.name, "巽");
  assert.equal(cast.useMutual.name, "兌");
  assert.equal(cast.relations.useMutualToBody.label, "用互克體");
  assert.equal(cast.relations.useMutualToUse.label, "用克用互");
  const analysis = buildMeihuaAnalysis(cast, "general");
  assert.match(analysis.middle.join("；"), /用互克體/u);
  assert.match(analysis.middle.join("；"), /用克用互/u);
});

test("用克用互只表示用互受制，不得误写成用互扶助用卦", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "丑" });
  assert.equal(cast.relations.useMutualToUse.kind, "body-controls-other");
  const middle = buildMeihuaAnalysis(cast, "general").middle.join("；");
  assert.match(middle, /用互受制/u);
  assert.doesNotMatch(middle, /这会扶助|用互又扶助/u);
});

test("用互对用卦的扶助、削弱和受制情形都有明确解释", () => {
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const found = new Map();
  for (const yearBranch of branches) {
    for (let lunarDay = 1; lunarDay <= 30 && found.size < 5; lunarDay += 1) {
      for (const hourBranch of branches) {
        const cast = castByLunarTime({ yearBranch, lunarMonth: 1, lunarDay, hourBranch });
        const effect = {
          "other-generates-body": "supports",
          same: "supports",
          "other-controls-body": "weakens",
          "body-generates-other": "weakens",
          "body-controls-other": "restrained",
        }[cast.relations.useMutualToUse.kind];
        const key = effect === "restrained" ? effect : `${effect}-${cast.relations.use.tone}`;
        if (!found.has(key)) found.set(key, buildMeihuaAnalysis(cast, "general").middle.join("；"));
      }
    }
  }
  assert.deepEqual(
    [...found.keys()].sort(),
    ["restrained", "supports-negative", "supports-positive", "weakens-negative", "weakens-positive"],
  );
  assert.match(found.get("supports-positive"), /用卦之势更强/u);
  assert.match(found.get("supports-negative"), /用卦之势更强/u);
  assert.match(found.get("weakens-positive"), /用卦之势减弱/u);
  assert.match(found.get("weakens-negative"), /用卦之势减弱/u);
  for (const text of found.values()) assert.doesNotMatch(text, /扶助有利|扶助不利|削弱有利|削弱不利/u);
  assert.match(found.get("restrained"), /用互受制/u);
});

test("用互对用卦只说明力量增减，不把体克用误写成增强助力", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "巳" });
  assert.equal(cast.relations.use.kind, "body-controls-other");
  assert.equal(cast.relations.useMutualToUse.kind, "same");
  assert.ok(cast.parties.use.count > cast.parties.body.count);

  const analysis = buildMeihuaAnalysis(cast, "general");
  assert.match(analysis.middle.join("；"), /用卦之势更强/u);
  assert.match(analysis.directConclusion, /所问事情一方的力量变强/u);
  assert.doesNotMatch(
    `${analysis.middle.join("；")} ${analysis.directConclusion}`,
    /扶助有利|增强眼下的助力|让眼下这股力量/u,
  );
});

test("体、用、体互、用互和变卦都计算月令旺衰", () => {
  const cast = castByLunarTime({ yearBranch: "辰", lunarMonth: 12, lunarDay: 17, hourBranch: "申" });
  assert.deepEqual(
    Object.keys(cast.seasons).sort(),
    ["body", "bodyMutual", "changed", "use", "useMutual"].sort(),
  );
  assert.equal(cast.seasons.body.state, "平");
  assert.equal(cast.seasons.use.state, "平");
  assert.equal(cast.seasons.bodyMutual.state, "平");
  assert.equal(cast.seasons.useMutual.state, "平");
  assert.equal(cast.seasons.changed.state, "旺");
});

test("体用同五行时体党和用党都从五处卦象完整统计", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "未" });
  assert.equal(cast.body.element, "火");
  assert.equal(cast.use.element, "火");
  assert.equal(cast.parties.body.count, 2);
  assert.equal(cast.parties.use.count, 2);
  assert.equal(cast.parties.body.count, cast.parties.use.count);
});

test("详细合看保留两互、五处旺衰和体党用党但不设置分值", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 2, hourBranch: "巳" });
  const analysis = buildMeihuaAnalysis(cast, "general");
  assert.match(analysis.balance, /中间.*体互.*用互/u);
  assert.match(analysis.balance, /体平、用旺、体互平、用互平、变衰/u);
  assert.match(analysis.balance, /体党|用党/u);
  assert.equal("overallScore" in analysis, false);
});

test("最终直白结论按用、互、变依次说清，不用首末两项代替整体判断", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 2, hourBranch: "巳" });
  assert.equal(cast.relations.use.tone, "positive");
  assert.equal(cast.relations.bodyMutualToBody.tone, "negative");
  assert.equal(cast.relations.useMutualToBody.tone, "negative");
  assert.equal(cast.relations.changed.tone, "positive");

  const direct = buildMeihuaAnalysis(cast, "general").directConclusion;
  assert.match(direct, /^直白地说：眼下，/u);
  assert.match(direct, /中间两处都有阻力/u);
  assert.match(direct, /到最后，/u);
  assert.ok(direct.indexOf("眼下") < direct.indexOf("中间"));
  assert.ok(direct.indexOf("中间") < direct.indexOf("到最后"));
  assert.doesNotMatch(direct, /前后都有利|可以推进|体互|用互|体党|用党|[旺衰]/u);
});

test("官讼只在体用比和时说明主和之义", () => {
  const same = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "未" });
  assert.equal(same.relations.use.kind, "same");
  assert.match(buildMeihuaAnalysis(same, "lawsuit").directConclusion, /和解/u);

  const notSame = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 2, hourBranch: "巳" });
  assert.notEqual(notSame.relations.use.kind, "same");
  assert.doesNotMatch(buildMeihuaAnalysis(notSame, "lawsuit").directConclusion, /和解|主和/u);
});

test("演算、关系、旺衰、体党用党和解析的来源键都能回到原文解释与章节", async () => {
  const data = JSON.parse(await readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8"));
  const cast = castByLunarTime({ yearBranch: "辰", lunarMonth: 12, lunarDay: 17, hourBranch: "申" });
  const analysis = buildMeihuaAnalysis(cast, "general");
  const sourceKeys = [
    ...cast.steps.flatMap((step) => step.sourceKeys),
    ...Object.values(cast.relations).flatMap((relation) => relation.sourceKeys),
    ...Object.values(cast.seasons).flatMap((season) => season.sourceKeys),
    ...Object.values(cast.parties).flatMap((party) => party.sourceKeys),
    ...analysis.sourceKeys,
  ];

  for (const sourceKey of new Set(sourceKeys)) {
    const passage = data.passages[sourceKey];
    assert.ok(passage, `来源键不存在：${sourceKey}`);
    assert.ok(passage.original, `来源缺原文：${sourceKey}`);
    assert.ok(passage.explanation, `来源缺解释：${sourceKey}`);
    assert.match(passage.source, /^《梅花易数》卷[一二三]/u, `来源缺卷章节：${sourceKey}`);
  }
});

test("五行生克覆盖全部二十五种体用组合", () => {
  const elements = ["木", "火", "土", "金", "水"];
  const expected = {
    木: { 木: "體用比和", 火: "體生用", 土: "體克用", 金: "用克體", 水: "用生體" },
    火: { 木: "用生體", 火: "體用比和", 土: "體生用", 金: "體克用", 水: "用克體" },
    土: { 木: "用克體", 火: "用生體", 土: "體用比和", 金: "體生用", 水: "體克用" },
    金: { 木: "體克用", 火: "用克體", 土: "用生體", 金: "體用比和", 水: "體生用" },
    水: { 木: "體生用", 火: "體克用", 土: "用克體", 金: "用生體", 水: "體用比和" },
  };
  const expectedKind = {
    體克用: "body-controls-other",
    用克體: "other-controls-body",
    體生用: "body-generates-other",
    用生體: "other-generates-body",
    體用比和: "same",
  };
  const expectedTone = {
    體克用: "positive",
    用克體: "negative",
    體生用: "negative",
    用生體: "positive",
    體用比和: "positive",
  };

  for (const body of elements) {
    for (const other of elements) {
      const relation = relationAgainstBody(body, other, "用");
      const expectedLabel = expected[body][other];
      assert.equal(relation.label, expectedLabel);
      assert.equal(relation.kind, expectedKind[expectedLabel]);
      assert.equal(relation.tone, expectedTone[expectedLabel]);
    }
  }
});

test("纯乾纯坤依卷一改取变卦之互", () => {
  const qian = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 7, hourBranch: "未" });
  assert.equal(qian.primaryBits, "111111");
  assert.equal(qian.mutual.source, "changed");
  assert.equal(qian.mutual.lower.name, "乾");
  assert.equal(qian.mutual.upper.name, "兌");

  const kun = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 6, hourBranch: "未" });
  assert.equal(kun.primaryBits, "000000");
  assert.equal(kun.mutual.source, "changed");
  assert.equal(kun.mutual.lower.name, "艮");
  assert.equal(kun.mutual.upper.name, "坎");
});

test("动爻在上卦时以上卦为用、下卦为体", () => {
  const cast = castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 1, hourBranch: "子" });
  assert.equal(cast.movingLine, 4);
  assert.equal(cast.body.position, "下卦");
  assert.equal(cast.body.name, "震");
  assert.equal(cast.use.position, "上卦");
  assert.equal(cast.use.name, "離");
});

test("输入必须是十二年支、十二时辰和有效农历月日", () => {
  assert.throws(
    () => castByLunarTime({ yearBranch: "甲", lunarMonth: 1, lunarDay: 1, hourBranch: "子" }),
    /年支/u,
  );
  assert.throws(
    () => castByLunarTime({ yearBranch: "子", lunarMonth: 13, lunarDay: 1, hourBranch: "子" }),
    /农历月/u,
  );
  assert.throws(
    () => castByLunarTime({ yearBranch: "子", lunarMonth: 1, lunarDay: 31, hourBranch: "子" }),
    /农历日/u,
  );
});

test("全部年月日时输入都能生成六十四卦内的完整演算记录", async () => {
  const [zhouyi, meihuaData] = await Promise.all([
    readFile(new URL("../app/data/zhouyi.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  const knownBits = new Set(zhouyi.hexagrams.map((item) => item.bitsBottomUp));
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const trigramBits = ["111", "110", "101", "100", "011", "010", "001", "000"];

  for (const yearBranch of branches) {
    for (let lunarMonth = 1; lunarMonth <= 12; lunarMonth += 1) {
      for (let lunarDay = 1; lunarDay <= 30; lunarDay += 1) {
        for (const hourBranch of branches) {
          const cast = castByLunarTime({ yearBranch, lunarMonth, lunarDay, hourBranch });
          assert.ok(knownBits.has(cast.primaryBits));
          assert.ok(knownBits.has(cast.mutual.bits));
          assert.ok(knownBits.has(cast.changed.bits));
          assert.ok(cast.movingLine >= 1 && cast.movingLine <= 6);
          assert.equal(cast.steps.length, 7);
          const upperNumber = ((branches.indexOf(yearBranch) + lunarMonth + lunarDay) % 8) + 1;
          const total = branches.indexOf(yearBranch) + 1 + lunarMonth + lunarDay + branches.indexOf(hourBranch) + 1;
          const lowerNumber = ((total - 1) % 8) + 1;
          const movingLine = ((total - 1) % 6) + 1;
          const expectedPrimary = `${trigramBits[lowerNumber - 1]}${trigramBits[upperNumber - 1]}`;
          const expectedChanged = [...expectedPrimary];
          expectedChanged[movingLine - 1] = expectedChanged[movingLine - 1] === "1" ? "0" : "1";
          const expectedChangedBits = expectedChanged.join("");
          const mutualSourceBits = expectedPrimary === "111111" || expectedPrimary === "000000" ? expectedChangedBits : expectedPrimary;
          const expectedLowerMutual = mutualSourceBits.slice(1, 4);
          const expectedUpperMutual = mutualSourceBits.slice(2, 5);
          assert.equal(cast.primaryBits, expectedPrimary);
          assert.equal(cast.changed.bits, expectedChangedBits);
          assert.equal(cast.movingLine, movingLine);
          assert.equal(cast.mutual.lower.bits, expectedLowerMutual);
          assert.equal(cast.mutual.upper.bits, expectedUpperMutual);
          assert.equal(cast.body.bits, movingLine <= 3 ? trigramBits[upperNumber - 1] : trigramBits[lowerNumber - 1]);
          assert.equal(cast.use.bits, movingLine <= 3 ? trigramBits[lowerNumber - 1] : trigramBits[upperNumber - 1]);
          assert.equal(cast.body.position, movingLine <= 3 ? "上卦" : "下卦");
          assert.equal(cast.bodyMutual.bits, movingLine <= 3 ? expectedUpperMutual : expectedLowerMutual);
          assert.equal(cast.useMutual.bits, movingLine <= 3 ? expectedLowerMutual : expectedUpperMutual);
          assert.ok(cast.steps.every((step) => step.sourceKeys?.length), "每一步演算必须绑定古籍规则");
          for (const step of cast.steps) {
            for (const sourceKey of step.sourceKeys) assert.ok(meihuaData.passages[sourceKey], `演算来源不存在：${sourceKey}`);
          }
        }
      }
    }
  }
});

test("七步动画逐项写入本次真实公式结果", () => {
  const cast = castByLunarTime({ yearBranch: "辰", lunarMonth: 12, lunarDay: 17, hourBranch: "申" });
  assert.deepEqual(
    cast.steps.map((step) => step.title),
    ["年月日合数", "除八定上卦", "加时定下卦", "除六定动爻", "取互卦", "动爻变卦", "分体用"],
  );
  assert.match(cast.steps[0].detail, /辰年取5.*合为34/u);
  assert.match(cast.steps[1].detail, /34除以八.*余2.*上卦为兌/u);
  assert.match(cast.steps[2].detail, /申时9.*总数43.*下卦为離/u);
  assert.match(cast.steps[3].detail, /43除以六.*余1.*第1爻动/u);
  assert.match(cast.steps[4].detail, /下互巽.*上互乾/u);
  assert.match(cast.steps[5].detail, /第1爻.*下卦離变为艮/u);
  assert.match(cast.steps[6].detail, /上卦兌为体.*下卦離为用.*用克體/u);
});

test("十二类所问都能生成当下、过程、末后与最终结论", async () => {
  const data = JSON.parse(await readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8"));
  const cast = castByLunarTime({ yearBranch: "辰", lunarMonth: 12, lunarDay: 17, hourBranch: "申" });
  const conclusions = new Set();
  for (const category of Object.keys(data.categories)) {
    const analysis = buildMeihuaAnalysis(cast, category);
    assert.ok(analysis.current);
    assert.equal(analysis.middle.length, 2);
    assert.ok(analysis.ending);
    assert.ok(analysis.balance);
    assert.match(analysis.directConclusion, /^直白地说：/u);
    conclusions.add(analysis.directConclusion);
  }
  assert.equal(conclusions.size, Object.keys(data.categories).length, "十二类所问必须使用各自的直白结论");
  assert.match(buildMeihuaAnalysis(cast, "health").directConclusion, /古籍|病势/u);
  assert.match(buildMeihuaAnalysis(cast, "lost").directConclusion, /失物/u);
  assert.match(buildMeihuaAnalysis(cast, "traveler").directConclusion, /行人/u);
  let bodyGeneratesUse;
  for (const yearBranch of ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]) {
    const candidate = castByLunarTime({ yearBranch, lunarMonth: 1, lunarDay: 1, hourBranch: "子" });
    if (candidate.relations.use.kind === "body-generates-other") {
      bodyGeneratesUse = candidate;
      break;
    }
  }
  assert.ok(bodyGeneratesUse, "测试输入必须覆盖体生用");
  assert.match(buildMeihuaAnalysis(bodyGeneratesUse, "lawsuit").current, /并非表示自己失理/u);
});

test("十二类所问逐项符合五种体用生克判断", () => {
  const expected = {
    general: {
      "body-controls-other": "事情受你掌握，所问可为",
      "other-controls-body": "事情反过来压住自己，所问不利",
      "body-generates-other": "自己不断向外付出，容易有耗失",
      "other-generates-body": "事情对自己有助益，容易得到推进",
      same: "双方气势相合，事情较顺",
    },
    marriage: {
      "body-controls-other": "婚事可成，但成得较迟",
      "other-controls-body": "婚事难成，勉强促成也容易有害",
      "body-generates-other": "婚事难成，或会因婚事有所损失",
      "other-generates-body": "婚事较易成，也可能因婚事有所得",
      same: "双方相合，婚事吉利",
    },
    plan: {
      "body-controls-other": "所谋可成，但成得较迟",
      "other-controls-body": "所谋难成，继续强求还可能有害",
      "body-generates-other": "谋划很多，真正落实的较少",
      "other-generates-body": "助力会来，事情较容易自然促成",
      same: "所谋与自身相合，结果较称意",
    },
    career: {
      "body-controls-other": "名位可成，但需要等待",
      "other-controls-body": "名位难成",
      "body-generates-other": "追求名位不易成功，也要防因名受损",
      "other-generates-body": "名位较易成，也可能因名有所得",
      same: "名位与自身相合，较为称意",
    },
    wealth: {
      "body-controls-other": "有财可得",
      "other-controls-body": "难以得财",
      "body-generates-other": "财上容易有损耗",
      "other-generates-body": "财上容易有进益",
      same: "财利较顺",
    },
    trade: {
      "body-controls-other": "交易有财",
      "other-controls-body": "交易难成",
      "body-generates-other": "交易难成，或会因交易有损失",
      "other-generates-body": "交易容易成交，成交后有财",
      same: "双方条件相合，交易容易成交",
    },
    travel: {
      "body-controls-other": "可以出行，到达后多能得意",
      "other-controls-body": "出行不利，途中容易遇到麻烦",
      "body-generates-other": "出行容易有额外破耗",
      "other-generates-body": "出行可能有意外所得",
      same: "出行较顺快",
    },
    traveler: {
      "body-controls-other": "行人会回来，但归来较迟",
      "other-controls-body": "行人暂难归来",
      "body-generates-other": "行人尚未归来",
      "other-generates-body": "行人将较快归来",
      same: "归期已经不远",
    },
    lost: {
      "body-controls-other": "失物可寻，但找到得较迟",
      "other-controls-body": "失物难寻",
      "body-generates-other": "失物不易再见",
      "other-generates-body": "失物较容易寻回",
      same: "失物多半没有真正丢远",
    },
    health: {
      "body-controls-other": "古籍把它解作病势较易安定",
      "other-controls-body": "古籍把它解作病势对人不利",
      "body-generates-other": "古籍把它解作病势迁延、较难好转",
      "other-generates-body": "古籍把它解作病势较易好转",
      same: "古籍把它解作病势较易安定",
    },
    lawsuit: {
      "body-controls-other": "古籍把诉讼局面解作自己一方占优",
      "other-controls-body": "古籍把诉讼局面解作对方占优",
      "body-generates-other": "古籍认为这并非表示自己失理，但可能因官讼有所损失",
      "other-generates-body": "古籍认为自己一方较易得理或有所得",
      same: "古籍把它解作有扶持、也有和解之意",
    },
    home: {
      "body-controls-other": "家宅多吉",
      "other-controls-body": "家宅多有不利",
      "body-generates-other": "家宅容易有耗散或失物之忧",
      "other-generates-body": "家宅容易有进益或馈送之喜",
      same: "家宅较安稳",
    },
  };

  const useCasts = new Map();
  const changedCasts = new Map();
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  for (const yearBranch of branches) {
    for (let lunarDay = 1; lunarDay <= 30 && (useCasts.size < 5 || changedCasts.size < 5); lunarDay += 1) {
      for (const hourBranch of branches) {
        const cast = castByLunarTime({ yearBranch, lunarMonth: 1, lunarDay, hourBranch });
        useCasts.set(cast.relations.use.kind, useCasts.get(cast.relations.use.kind) ?? cast);
        changedCasts.set(cast.relations.changed.kind, changedCasts.get(cast.relations.changed.kind) ?? cast);
      }
    }
  }
  assert.equal(useCasts.size, 5);
  assert.equal(changedCasts.size, 5);

  for (const [category, rules] of Object.entries(expected)) {
    for (const [kind, wording] of Object.entries(rules)) {
      const currentAnalysis = buildMeihuaAnalysis(useCasts.get(kind), category);
      const endingAnalysis = buildMeihuaAnalysis(changedCasts.get(kind), category);
      assert.match(currentAnalysis.current, new RegExp(wording, "u"), `${category}/${kind} 当下判断错误`);
      assert.match(currentAnalysis.directConclusion, new RegExp(wording, "u"), `${category}/${kind} 直白当下错误`);
      assert.match(endingAnalysis.ending, new RegExp(wording, "u"), `${category}/${kind} 末后判断错误`);
      assert.match(endingAnalysis.directConclusion, new RegExp(wording, "u"), `${category}/${kind} 直白末后错误`);
    }
  }
});

test("十二类所问在四种首末走势下都按眼下、中间、末后给出直白结论", async () => {
  const data = JSON.parse(await readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8"));
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const casts = {};
  for (const yearBranch of branches) {
    for (let lunarDay = 1; lunarDay <= 30 && Object.keys(casts).length < 4; lunarDay += 1) {
      for (const hourBranch of branches) {
        const cast = castByLunarTime({ yearBranch, lunarMonth: 1, lunarDay, hourBranch });
        const key = `${cast.relations.use.tone}-${cast.relations.changed.tone}`;
        casts[key] ??= cast;
      }
    }
  }
  assert.deepEqual(Object.keys(casts).sort(), ["negative-negative", "negative-positive", "positive-negative", "positive-positive"]);

  const expectedSubject = {
    general: /事情|所问/u,
    marriage: /婚事/u,
    plan: /所谋|谋划/u,
    career: /名位/u,
    wealth: /财/u,
    trade: /交易/u,
    travel: /出行/u,
    traveler: /行人|归/u,
    lost: /失物/u,
    health: /病势/u,
    lawsuit: /诉讼|官讼|己方|自己一方|对方/u,
    home: /家宅/u,
  };
  const outcomeCasts = [
    casts["positive-positive"],
    casts["negative-positive"],
    casts["positive-negative"],
    casts["negative-negative"],
  ];
  for (const category of Object.keys(data.categories)) {
    outcomeCasts.forEach((cast) => {
      const direct = buildMeihuaAnalysis(cast, category).directConclusion;
      assert.match(direct, expectedSubject[category]);
      assert.match(direct, /^直白地说：眼下，.+；中间.+；到最后，.+。$/u);
      assert.doesNotMatch(direct, /体互|用互|体党|用党|[旺衰]/u);
    });
  }
});

test("梅花入口有完整的启动、演算动画、结果、古文解释和解析区", async () => {
  const html = await readFile(new URL("../app/index.html", import.meta.url), "utf8");
  const hub = await readFile(new URL("../app/hub.js", import.meta.url), "utf8");
  const ui = await readFile(new URL("../app/meihua-ui.js", import.meta.url), "utf8");

  for (const phrase of [
    'id="meihua-workspace"',
    'id="meihua-form"',
    "开始起卦",
    'id="meihua-animation"',
    'id="meihua-results"',
    "古籍原文",
    "解析",
  ]) {
    assert.ok(html.includes(phrase), `梅花页面缺少：${phrase}`);
  }
  assert.match(hub, /method\.workspace === "meihua"/u);
  assert.match(ui, /cast\.steps/u, "过程动画必须消费本次真实演算步骤");
  assert.match(ui, /directConclusion/u, "结果末尾必须显示直白结论");
  assert.doesNotMatch(ui, /classicExplanations|directConclusions|renderZhouyiPassages/u, "先天年月日時法不得把《周易》爻辞纳入主解析");
  assert.match(ui, /questionSnapshot/u, "所问之事必须在按下起卦时锁定");
  assert.match(ui, /resetRunView/u, "取消或切换后必须清除未完成动画");
  assert.match(ui, /dom\.animation\.focus/u, "起卦后必须把视线移到演算过程");
  assert.ok(
    ui.indexOf("const questionSnapshot") < ui.indexOf("await waitForStep"),
    "所问快照必须在动画开始前取得",
  );
  assert.match(ui, /renderResult\(\{[^}]*questionSnapshot[^}]*\}\)/u);
  assert.match(ui, /dom\.numberStage\.replaceChildren\(\)/u);
  assert.match(ui, /dom\.steps\.replaceChildren\(\)/u);
  assert.match(ui, /node\.setAttribute\("aria-current", "step"\)/u);
  assert.match(html, /id="meihua-progress"[^>]*role="status"[^>]*aria-live="polite"/u);
  assert.doesNotMatch(html, /id="meihua-(?:primary|line|changed)-original"/u, "先天法结果区不得残留周易卦爻辞");
  assert.match(ui, /document\.addEventListener\("meihua:cancel", cancelRun\)/u);
  assert.match(ui, /if \(token !== runToken\) return/u, "切换或收起后必须终止隐藏区演算");
  assert.match(ui, /if \(reducedMotion\(\)\) return Promise\.resolve\(\)/u);
  assert.match(ui, /renderMutualSummary/u, "互卦应显示上下互，不把六十四卦名当成古籍原称");
  assert.match(ui, /cast\.bodyMutual/u);
  assert.match(ui, /cast\.useMutual/u);
  assert.equal(
    (ui.match(/summary-direct-conclusion/gu) ?? []).length,
    1,
    "最终直白结论必须只在解析末尾生成一次",
  );
});

test("梅花古籍数据逐条保留原文、解释和卷章节", async () => {
  const raw = await readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8");
  const data = JSON.parse(raw);

  for (const key of ["cast", "fiveElements", "bodyUse", "sequence", "innate", "mutualRoles", "season", "seasonRule", "partyRule", "observation"]) {
    const passage = data.passages[key];
    assert.ok(passage.original);
    assert.ok(passage.explanation);
    assert.match(passage.source, /^《梅花易数》卷[一二三]/u);
  }
  for (const key of [
    "general",
    "marriage",
    "plan",
    "career",
    "wealth",
    "trade",
    "travel",
    "traveler",
    "lost",
    "health",
    "lawsuit",
    "home",
  ]) {
    assert.ok(data.categories[key]?.original, `缺少所问类别原文：${key}`);
    assert.ok(data.categories[key]?.explanation, `缺少所问类别解释：${key}`);
    assert.match(data.categories[key]?.source, /^《梅花易数》卷二/u);
  }
  assert.match(data.categories.lawsuit.original, /體生用，非為失理/u);

  for (const [key, passage] of Object.entries(data.passages)) {
    assert.doesNotMatch(passage.explanation, /[\r\n]/u, `古文解释不能分段：${key}`);
    assert.equal((passage.explanation.match(/[。！？]/gu) ?? []).length, 1, `古文下方必须只有一句解释：${key}`);
  }
  for (const [key, category] of Object.entries(data.categories)) {
    assert.doesNotMatch(category.explanation, /[\r\n]/u, `类别解释不能分段：${key}`);
    assert.equal((category.explanation.match(/[。！？]/gu) ?? []).length, 1, `类别古文下方必须只有一句解释：${key}`);
  }
});
