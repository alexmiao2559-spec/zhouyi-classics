import assert from "node:assert/strict";
import test from "node:test";

import { BIRTH_CYCLE_ENGINES } from "../app/engines/birth-cycles.js";
import { getMethodById } from "../app/methods.js";

const FIXED_CONTEXT = {
  random: () => 0.25,
  now: () => new Date("2026-08-25T10:30:00+08:00"),
};

function run(methodId, inputs) {
  return BIRTH_CYCLE_ENGINES[methodId].run(inputs, FIXED_CONTEXT);
}

function item(output, label) {
  const found = output.result.items.find((entry) => entry.label === label);
  assert.ok(found, `缺少结果项：${label}`);
  return String(found.value);
}

function assertCanonicalOutput(output, methodId) {
  assert.ok(output && typeof output === "object", `${methodId} 未返回对象`);
  assert.ok(output.stages.length >= 3, `${methodId} 缺少过程`);
  for (const stage of output.stages) {
    assert.ok(stage.title?.trim(), `${methodId} 过程标题为空`);
    assert.ok(stage.detail?.trim(), `${methodId} 过程内容为空`);
  }
  assert.ok(output.result.title?.trim(), `${methodId} 结果标题为空`);
  assert.ok(output.result.subtitle?.trim(), `${methodId} 结果摘要为空`);
  assert.ok(output.result.items.length >= 2, `${methodId} 结果项不足`);
  for (const entry of output.result.items) {
    assert.ok(entry.label?.trim(), `${methodId} 结果标签为空`);
    assert.ok(String(entry.value).trim(), `${methodId} 结果值为空`);
    if ("detail" in entry) assert.ok(entry.detail?.trim(), `${methodId} 结果说明为空`);
  }
  assert.ok(output.passages.length >= 1, `${methodId} 缺少古籍原文`);
  for (const passage of output.passages) {
    for (const field of ["title", "original", "explanation", "source"]) {
      assert.ok(passage[field]?.trim(), `${methodId} 古籍字段 ${field} 为空`);
    }
    assert.doesNotMatch(passage.source, /https?:|版本|校勘|哈希|维基/u);
    assert.match(passage.source, /^《[^》]+》(?:卷|篇)/u);
    assert.doesNotMatch(passage.explanation, /[\r\n]/u);
    assert.equal((passage.explanation.match(/[。！？]/gu) ?? []).length, 1, `${methodId} 每段古文只配一句解释`);
  }
  assert.ok(output.analysis.paragraphs.length >= 1, `${methodId} 缺少解析段落`);
  for (const paragraph of output.analysis.paragraphs) {
    assert.ok(paragraph.title?.trim(), `${methodId} 解析标题为空`);
    assert.ok(paragraph.text?.trim(), `${methodId} 解析正文为空`);
  }
  assert.ok(output.analysis.direct?.trim(), `${methodId} 缺少直白结论`);
}

test("五个出生与历史周期引擎均从固定入口同步返回规范结构", () => {
  assert.deepEqual(Object.keys(BIRTH_CYCLE_ENGINES).sort(), ["huangji-history", "qizheng", "yanqin", "ziping", "ziwei"]);
  const samples = {
    ziping: {
      calendar: "公历",
      "birth-date": "2024-02-10",
      "birth-time": "10:30",
      "birth-place": "北京",
      timezone: "UTC+8",
      "solar-time": "使用标准时",
      sex: "男",
    },
    ziwei: {
      calendar: "农历",
      "lunar-year": "1990",
      "lunar-month": "4",
      "lunar-day": "23",
      "leap-month": "不是闰月",
      "birth-time": "10:30",
    },
    qizheng: { "birth-date": "2024-02-10", "birth-time": "10:30", "birth-place": "116.4,39.9" },
    yanqin: { "birth-date": "2024-02-10", "birth-time": "10:30" },
    "huangji-history": { year: "2026", level: "世" },
  };
  for (const [methodId, inputs] of Object.entries(samples)) {
    const output = run(methodId, inputs);
    assertCanonicalOutput(output, methodId);
    assert.equal(output instanceof Promise, false, `${methodId} 必须同步返回`);
  }
});

test("子平按立春、节令、日序和五鼠遁排出四柱、藏干、十神与月令旺衰", () => {
  const output = run("ziping", {
    calendar: "公历",
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex: "男",
  });

  assert.equal(item(output, "四柱"), "甲辰｜丙寅｜甲辰｜己巳");
  assert.match(item(output, "藏干"), /辰：戊、乙、癸.*寅：甲、丙、戊.*巳：丙、戊、庚/u);
  assert.match(item(output, "十神"), /年干甲：比肩.*月干丙：食神.*时干己：正财/u);
  assert.equal(item(output, "旺衰"), "甲木生于寅月：旺");
  assert.equal(item(output, "大运顺逆"), "阳年男命顺行");
  assert.equal(item(output, "大运干支"), "丁卯、戊辰、己巳、庚午、辛未、壬申、癸酉、甲戌");
  assert.equal(item(output, "起运岁月"), "约7岁11个月29天");
  assert.match(item(output, "大运口径"), /生日后未来节气.*三日折一年.*程序节气公式/u);
  assert.doesNotMatch(JSON.stringify(output), /未推起运|不虚构起运/u);
  assert.match(output.analysis.direct, /日主是甲木.*寅月.*旺.*甲辰、丙寅、甲辰、己巳/u);

  const imprisoned = run("ziping", {
    calendar: "公历",
    "birth-date": "1990-05-17",
    "birth-time": "10:30",
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex: "男",
  });
  const seasonPassage = imprisoned.passages.find((passage) => passage.title === "月令察旺衰");
  assert.match(seasonPassage.explanation, /囚.*不当令.*受制偏弱的一档/u);
  assert.match(imprisoned.analysis.direct, /囚.*不当令.*受制偏弱的一档/u);
});

test("子平大运按阳男阴女顺、阴男阳女逆列八步，并按交节实历三日折一年", () => {
  const make = (date, sex) => run("ziping", {
    calendar: "公历",
    "birth-date": date,
    "birth-time": "10:30",
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex,
  });
  const cases = [
    [make("2024-02-10", "男"), "阳年男命顺行", "丁卯、戊辰、己巳、庚午、辛未、壬申、癸酉、甲戌", "约7岁11个月29天", /生日后未来节气惊蛰/u],
    [make("2024-02-10", "女"), "阳年女命逆行", "乙丑、甲子、癸亥、壬戌、辛酉、庚申、己未、戊午", "约1岁11个月0天", /生日前过去节气立春/u],
    [make("2023-02-10", "男"), "阴年男命逆行", "癸丑、壬子、辛亥、庚戌、己酉、戊申、丁未、丙午", "约1岁11个月29天", /生日前过去节气立春/u],
    [make("2023-02-10", "女"), "阴年女命顺行", "乙卯、丙辰、丁巳、戊午、己未、庚申、辛酉、壬戌", "约7岁11个月1天", /生日后未来节气惊蛰/u],
  ];
  for (const [output, direction, sequence, startAge, boundary] of cases) {
    assert.equal(item(output, "大运顺逆"), direction);
    assert.equal(item(output, "大运干支"), sequence);
    assert.equal(item(output, "起运岁月"), startAge);
    assert.match(item(output, "大运口径"), boundary);
    assert.match(item(output, "大运口径"), /三日折一年/u);
    assert.ok(output.passages.some((passage) => /三日為年/u.test(passage.original)));
  }
});

test("紫微按月时安命身、逆布十二宫、纳音定局并安紫微与两组主星", () => {
  const output = run("ziwei", {
    calendar: "农历",
    "lunar-year": "1990",
    "lunar-month": "4",
    "lunar-day": "23",
    "leap-month": "不是闰月",
    "birth-time": "10:30",
  });

  assert.equal(item(output, "命宫"), "子");
  assert.equal(item(output, "身宫"), "戌");
  assert.equal(item(output, "五行局"), "火六局");
  assert.equal(item(output, "紫微"), "辰宫");
  assert.match(item(output, "十二宫"), /^命宫子、兄弟亥、妻妾戌、子女酉、财帛申、疾厄未、迁移午、奴仆巳、官禄辰、田宅卯、福德寅、父母丑$/u);
  assert.match(item(output, "主星安置"), /紫微辰、天机卯、太阳丑、武曲子、天同亥、廉贞申/u);
  assert.match(item(output, "主星安置"), /天府子、太阴丑、贪狼寅、巨门卯、天相辰、天梁巳、七杀午、破军戌/u);
});

test("紫微闰月依卷二安身命例作下一月安命身", () => {
  const output = run("ziwei", {
    calendar: "农历",
    "lunar-year": "2023",
    "lunar-month": "2",
    "lunar-day": "1",
    "leap-month": "闰月",
    "birth-time": "10:30",
  });

  assert.equal(item(output, "安宫月份"), "闰二月作三月");
  assert.equal(item(output, "命宫"), "亥");
  assert.equal(item(output, "身宫"), "酉");
  const rule = output.passages.find((passage) => passage.title === "安身命例");
  assert.ok(rule, "缺少卷二安身命例");
  assert.equal(rule.source, "《紫微斗数全书》卷二“安身命例”");
  assert.match(rule.original, /閏月正月生者要在二月內起安身命.*凡有閏月/u);
});

test("子平只把经度校正称为地方平太阳时，并同步字段、错误和结果文案", () => {
  const method = getMethodById("ziping");
  const field = method.fields.find((entry) => entry.id === "solar-time");
  assert.deepEqual(field.options, ["使用标准时", "校正地方平太阳时（仅经度校正）"]);

  const output = run("ziping", {
    calendar: "公历",
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
    "birth-place": "116.4,39.9",
    timezone: "UTC+8",
    "solar-time": "校正地方平太阳时（仅经度校正）",
    sex: "男",
  });
  assert.match(item(output, "时间口径"), /地方平太阳时（仅经度校正）.*-14\.4分钟/u);
  assert.equal(item(output, "排盘时刻"), "公历2024年2月10日10:15（地方平太阳时，巳时）");
  assert.doesNotMatch(JSON.stringify(output), /真太阳时/u);
  assert.throws(
    () => run("ziping", {
      calendar: "公历", "birth-date": "2024-02-10", "birth-time": "10:30", "birth-place": "116.4,39.9",
      timezone: "UTC+8", "solar-time": "校正真太阳时", sex: "男",
    }),
    /地方平太阳时（仅经度校正）/u,
  );

  const crossedDate = run("ziping", {
    "birth-date": "2024-02-10",
    "birth-time": "00:05",
    "birth-place": "73,39.9",
    timezone: "UTC+8",
    "solar-time": "校正地方平太阳时（仅经度校正）",
    sex: "男",
  });
  assert.equal(item(crossedDate, "排盘时刻"), "公历2024年2月9日20:57（地方平太阳时，戌时）");
  assert.equal(item(crossedDate, "四柱"), "甲辰｜丙寅｜癸卯｜壬戌");
});

test("子平与演禽的日柱均在午夜换日，23:00子初不提前换日", () => {
  const ziping = (date, time) => run("ziping", {
    calendar: "公历",
    "birth-date": date,
    "birth-time": time,
    "birth-place": "北京",
    timezone: "UTC+8",
    "solar-time": "使用标准时",
    sex: "男",
  });
  const zipingDay = (output) => item(output, "四柱").split("｜")[2];
  const before = ziping("2024-02-10", "22:59");
  const atZi = ziping("2024-02-10", "23:00");
  const nextMidnight = ziping("2024-02-11", "00:00");
  assert.equal(zipingDay(before), zipingDay(atZi));
  assert.notEqual(zipingDay(atZi), zipingDay(nextMidnight));
  assert.match(item(atZi, "换日口径"), /午夜00:00换日.*不采用23:00子初换日/u);

  const yanqinBefore = run("yanqin", { "birth-date": "2024-02-10", "birth-time": "22:59" });
  const yanqinAtZi = run("yanqin", { "birth-date": "2024-02-10", "birth-time": "23:00" });
  const yanqinNext = run("yanqin", { "birth-date": "2024-02-11", "birth-time": "00:00" });
  assert.equal(item(yanqinBefore, "日柱"), item(yanqinAtZi, "日柱"));
  assert.notEqual(item(yanqinAtZi, "日柱"), item(yanqinNext, "日柱"));
  assert.match(item(yanqinAtZi, "换日口径"), /午夜00:00换日.*不采用23:00子初换日/u);
});

test("出生组字段只保留参与当前计算的输入", () => {
  for (const methodId of ["qizheng", "yanqin", "ziwei"]) {
    const ids = getMethodById(methodId).fields.map((entry) => entry.id);
    assert.ok(!ids.includes("sex"), `${methodId} 不应要求未参与计算的性别`);
  }
  const ziweiIds = getMethodById("ziwei").fields.map((entry) => entry.id);
  assert.ok(!ziweiIds.includes("birth-place"), "ziwei 不应要求未参与计算的出生地点");
  assert.equal(getMethodById("qizheng").fields.find((entry) => entry.id === "birth-place").label, "出生地点（仅记录）");

  assert.doesNotThrow(() => run("qizheng", {
    "birth-date": "2024-02-10", "birth-time": "10:30", "birth-place": "116.4,39.9",
  }));
  assert.doesNotThrow(() => run("yanqin", { "birth-date": "2024-02-10", "birth-time": "10:30" }));
});

test("七政四余复现最近已过冬至以来的古书平均行度增量，不冒充星体位置", () => {
  const first = run("qizheng", {
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
    "birth-place": "116.4,39.9",
  });
  const next = run("qizheng", {
    "birth-date": "2024-02-11",
    "birth-time": "10:30",
    "birth-place": "经度116.4 纬度39.9",
  });

  assert.equal(item(first, "地点坐标"), "东经116.400°，北纬39.900°");
  assert.match(item(first, "起算点"), /2023年冬至.*各曜增量记为0°.*不代表.*实际宫度/u);
  assert.match(item(first, "推算口径"), /古书平均行度增量.*不是星体位置.*不是实测星历/u);
  const degree = (output, label) => Number(item(output, label).match(/([0-9]+(?:\.[0-9]+)?)°/u)[1]);
  const delta = (label) => degree(next, label) - degree(first, label);
  assert.ok(Math.abs(delta("太阳") - 1) < 0.001);
  assert.ok(Math.abs(delta("太阴") - 13) < 0.001);
  assert.ok(Math.abs(delta("岁星") - 0.2) < 0.001);
  assert.ok(Math.abs(delta("罗睺") - 1 / 18) < 0.001);
  assert.match(item(first, "罗睺"), /°增量（逆行）/u);
  for (const label of ["太阳", "太阴", "岁星", "荧惑", "镇星", "太白", "辰星", "紫气", "月孛", "罗睺", "计都"]) {
    const value = item(first, label).match(/^([0-9.]+°)/u)?.[1];
    assert.ok(value && first.analysis.direct.includes(`${label}${value}`), `解析末句没有写出${label}的本次增量`);
  }
  assert.match(first.analysis.direct, /只表示从最近已过冬至起累计走了多少度.*不是星体所在宫度.*不能当作精密出生星盘/u);
  assert.doesNotMatch(JSON.stringify(first), /2000-01-01|固定纪元|古书平均行度的相对位置/u);

  const afterSolstice = run("qizheng", {
    "birth-date": "2024-12-23",
    "birth-time": "10:30",
    "birth-place": "东经151.2，南纬33.9",
  });
  assert.equal(item(afterSolstice, "地点坐标"), "东经151.200°，南纬33.900°");
  assert.match(item(afterSolstice, "起算点"), /2024年冬至/u);
  assert.ok(degree(afterSolstice, "太阳") < 3, "冬至后应从新的增量零点重新累计");

  const noCoordinates = run("qizheng", {
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
    "birth-place": "北京",
  });
  assert.match(item(noCoordinates, "地点坐标"), /未从地点文字取得经纬度/u);
});

test("演禽以六十日柱回链原书取化，并列出日时地支所属三禽", () => {
  const output = run("yanqin", {
    "birth-date": "2024-02-10",
    "birth-time": "10:30",
  });

  assert.equal(item(output, "日柱"), "甲辰");
  assert.equal(item(output, "日支三禽"), "辰：龙、蛟、鲸");
  assert.equal(item(output, "日柱取化"), "甲辰：蛟");
  assert.equal(item(output, "时支三禽"), "巳：蛇、鳝、蚓");
  const branchPassage = output.passages.find((passage) => passage.title.includes("支五干歌诀"));
  assert.match(branchPassage.original, /甲辰蛟/u);
  assert.match(output.analysis.direct, /甲辰日.*蛟.*辰支三禽为龙、蛟、鲸/u);
  assert.doesNotMatch(JSON.stringify(output), /异本|版本边界|逐字查证|不把后世/u);
});

test("演禽遍历连续六十日柱，每次取化都能在本支五个日干的原文中回查", () => {
  const seen = new Set();
  const start = Date.UTC(2024, 1, 10);
  for (let offset = 0; offset < 60; offset += 1) {
    const date = new Date(start + offset * 86400000);
    const iso = date.toISOString().slice(0, 10);
    const output = run("yanqin", { "birth-date": iso, "birth-time": "10:30" });
    const pillar = item(output, "日柱");
    const transform = item(output, "日柱取化").replace(`${pillar}：`, "");
    assert.ok(item(output, "总取化道").startsWith(pillar), `${pillar} 与总取化道未对齐`);
    const shownOriginals = output.passages
      .filter((entry) => entry.title.includes("支五干"))
      .map((entry) => entry.original)
      .join("\n");
    seen.add(pillar);
    assert.match(shownOriginals, new RegExp(pillar, "u"), `${pillar} 未显示本支五个日干原文`);
    assert.ok(shownOriginals.includes(transform), `${pillar} 的取化“${transform}”无法在显示原文中回查`);
  }
  assert.equal(seen.size, 60);
});

test("皇极经世以唐尧甲辰年表反校元会运世周期，只定位历史周期", () => {
  assert.equal(getMethodById("huangji-history").summary, "按历史年份和元、会、运、世层级定位原书周期。");
  assert.doesNotMatch(getMethodById("huangji-history").summary, /卦序/u);
  const current = run("huangji-history", { year: "2026", level: "世" });
  assert.equal(item(current, "元"), "第1元");
  assert.equal(item(current, "会"), "午会（第7会）");
  assert.equal(item(current, "运"), "第192运（午会第12运）");
  assert.equal(item(current, "世"), "第2302世（酉世，本运第10世）");
  assert.equal(item(current, "世内年序"), "第13年");
  assert.equal(item(current, "本世范围"), "公元2014年至公元2043年");
  assert.match(current.analysis.direct, /2026年位于第1元、午会、第192运、第2302世.*不作个人吉凶判断/u);

  const yao = run("huangji-history", { year: "-2357", level: "世" });
  assert.equal(item(yao, "世"), "第2156世（未世，本运第8世）");
  assert.equal(item(yao, "世内年序"), "第11年");
});

test("皇极查看层级会改变结果首项、标题和解析重点", () => {
  for (const level of ["元", "会", "运", "世"]) {
    const output = run("huangji-history", { year: "2026", level });
    assert.equal(output.result.items[0].label, level);
    assert.match(output.result.title, new RegExp(`${level}层`, "u"));
    assert.match(output.result.subtitle, new RegExp(`重点：${level}`, "u"));
    assert.equal(output.analysis.paragraphs[0].title, `${level}层重点`);
  }
});

test("公历和农历入口回到同一出生日时得到同一紫微核心", () => {
  const lunar = run("ziwei", {
    calendar: "农历", "lunar-year": "1990", "lunar-month": "4", "lunar-day": "23", "leap-month": "不是闰月",
    "birth-time": "10:30",
  });
  const solar = run("ziwei", {
    calendar: "公历", "birth-date": "1990-05-17", "birth-time": "10:30",
  });
  for (const label of ["命宫", "身宫", "十二宫", "五行局", "紫微", "主星安置"]) {
    assert.equal(item(solar, label), item(lunar, label), label);
  }

  const firstDay = run("ziwei", {
    calendar: "农历", "lunar-year": "1990", "lunar-month": "4", "lunar-day": "1", "leap-month": "不是闰月",
    "birth-time": "10:30",
  });
  assert.equal(item(firstDay, "五行局"), "火六局");
  assert.equal(item(firstDay, "紫微"), "酉宫", "火六局初一应依原书例安紫微于酉");
});

test("出生日期、必填项和非法输入均在引擎边界拒绝", () => {
  for (const methodId of ["ziping", "ziwei", "qizheng", "yanqin"]) {
    assert.throws(() => run(methodId, {}), /必填|出生/u, `${methodId} 未拒绝缺项`);
  }
  assert.throws(
    () => run("ziping", { calendar: "公历", "birth-date": "2024-02-30", "birth-time": "10:30", sex: "男" }),
    /日期/u,
  );
  assert.throws(
    () => run("qizheng", { "birth-date": "1800-01-01", "birth-time": "10:30", "birth-place": "北京", sex: "男" }),
    /1901.*2099/u,
  );
  assert.throws(
    () => run("yanqin", { "birth-date": "2024-02-10", "birth-time": "24:00", sex: "男" }),
    /时间/u,
  );
  assert.throws(
    () => run("ziwei", { calendar: "农历", "lunar-year": "1990", "lunar-month": "4", "lunar-day": "31", "birth-time": "10:30", sex: "女" }),
    /农历日/u,
  );
  assert.throws(() => run("huangji-history", { year: "0", level: "世" }), /公元纪年没有0年/u);
  assert.throws(() => run("huangji-history", { year: "70000", level: "世" }), /67017.*62583/u);
  assert.throws(
    () => run("ziping", { calendar: "公历", "birth-date": "2024-02-10", "birth-time": "10:30", sex: "男", timezone: "UTC+8", "solar-time": "使用标准时" }),
    /出生地点.*必填/u,
  );
  assert.throws(
    () => run("ziping", { calendar: "公历", "birth-date": "2024-02-10", "birth-time": "10:30", "birth-place": "北京", sex: "男", "solar-time": "使用标准时" }),
    /时区.*必填/u,
  );
  assert.throws(
    () => run("ziwei", { calendar: "农历", "lunar-year": "1990", "lunar-month": "4", "lunar-day": "23", "birth-time": "10:30", "birth-place": "北京", sex: "男" }),
    /闰月标记.*必填/u,
  );
});
