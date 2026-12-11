import guandiCorpus from "../data/guandi-signs.json" with { type: "json" };
import guandiModernExplanations from "../data/guandi-modern-explanations.json" with { type: "json" };
import lingqiCorpus from "../data/lingqi-cases.json" with { type: "json" };
import lingqiModernExplanations from "../data/lingqi-modern-explanations.json" with { type: "json" };
import qianxuCorpus from "../data/qianxu-corpus.json" with { type: "json" };
import qianxuModernExplanations from "../data/qianxu-modern-explanations.json" with { type: "json" };
import taixuanCorpus from "../data/taixuan-corpus.json" with { type: "json" };
import taixuanModernExplanations from "../data/taixuan-modern-explanations.json" with { type: "json" };
import { XIAOLIUREN } from "../data/question-implements-data.js";
import { parseGregorianDateTime } from "./calendar.js";
import { HUOZHULIN_ENGINE } from "./huozhulin.js";
import { ZHANCHA_ENGINE } from "./zhancha.js";

const HOURS = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const TAIXUAN_LAST_KIND = ["思", "福", "祸"];
const TAIXUAN_LAST_LEVEL = ["下", "中", "上"];
const TAIXUAN_METHOD_ORIGINAL = "三十有六而筴視焉。天以三分，終於六成，故十有八策。天不施地不成，因而倍之，地則虛三以扮天十八也。別一以挂于左手之小指，中分其餘，以三搜之，并餘於艻。一艻之後而數，其餘七為一，八為二，九為三。六筭而策道窮也。";
const QIANXU_POSITION_LABELS = ["初", "二", "三", "四", "五", "六", "上"];
const QIANXU_NO_CHANGE_NAMES = new Set(["元", "齊", "餘"]);

const QIANXU_NAME_ROWS = Object.freeze([
  ["元", "裒", "柔", "剛", "雍", "昧", "續", "罹", "賓", "育"],
  ["蠢", "訒", "宜", "忱", "喆", "戛", "湛", "𢦦", "聲"],
  ["容", "言", "慮", "聆", "覿", "繇", "斆", "興"],
  ["徒", "醜", "隸", "林", "禋", "準", "痡"],
  ["齊", "泯", "昭", "范", "卻", "庸"],
  ["造", "隆", "散", "餘", "妥"],
  ["考", "特", "偶", "暱"],
  ["歬", "懠", "得"],
  ["乂", "資"],
  ["績"],
]);

const QIANXU_BY_PAIR = new Map();
QIANXU_NAME_ROWS.forEach((row, rowIndex) => {
  row.forEach((name, offset) => QIANXU_BY_PAIR.set(`${rowIndex + 1}-${rowIndex + offset + 1}`, name));
});
const QIANXU_BY_NAME = new Map(qianxuCorpus.names.map((entry) => [entry.name, entry]));
const LINGQI_BY_STATE = new Map(lingqiCorpus.cases.map((entry) => [entry.stateKey, entry]));

const XIAOLIUREN_DIRECT = Object.freeze({
  大安: "百事皆吉，失物仍在，行人尚未动身。",
  留連: "诸事难成，谋求尚不明朗，官事只宜缓办。",
  速喜: "喜讯即将到来，行人会来，公事可了结。",
  赤口: "有口舌与官灾，行人会受惊。",
  小吉: "行人会到，交往与交易有利。",
  空亡: "求财无利，行人有灾，诸事难成。",
});

const QIANXU_DIRECT = Object.freeze({
  吉: "“吉”表示本变判辞为吉。",
  凶: "“凶”表示本变判辞为凶。",
  臧: "“臧”在这里是善、美好的判断。",
  否: "“否”在这里是不善、不利的判断。",
  平: "“平”表示原文未再分明吉凶。",
});

function textValue(value) {
  return value == null ? "" : String(value).trim();
}

function questionLead(inputs) {
  const question = textValue(inputs.question);
  return question ? `你问“${question}”，` : "这次";
}

function splitTokens(value) {
  if (Array.isArray(value)) return value.map(Number);
  return textValue(value).split(/[\s,，、;；|｜]+/u).filter(Boolean).map(Number);
}

function integerInRange(value, minimum, maximum, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw new Error(`${label}必须是${minimum}至${maximum}的整数。`);
  }
  return number;
}

function randomUnit(context) {
  const random = typeof context?.random === "function" ? context.random : Math.random;
  const value = Number(random());
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error("随机函数必须返回大于等于零且小于一的数。");
  return value;
}

function randomInteger(minimum, maximum, context) {
  return minimum + Math.floor(randomUnit(context) * (maximum - minimum + 1));
}

function resultItem(label, value, detail = "") {
  return { label, value, detail };
}

function passage(title, original, explanation, source) {
  return { title, original: textValue(original), explanation: textValue(explanation), source };
}

function analysisParagraph(title, text) {
  return { title, text };
}

function qianxuNameExplanation(name) {
  const value = textValue(qianxuModernExplanations.names?.[name]);
  if (!value) throw new Error(`《潜虚》“${name}”缺少现代解释。`);
  return value;
}

function qianxuVariantExplanation(name, position) {
  const key = `${name}-${position}`;
  const value = textValue(qianxuModernExplanations.variants?.[key]);
  if (!value) throw new Error(`《潜虚》“${name}”第${position}变缺少现代解释。`);
  return value;
}

function simulateTaixuanCalculation(context) {
  const firstLeft = randomInteger(1, 31, context);
  const firstRight = 32 - firstLeft;
  const firstRemoved = remainderBy(firstLeft, 3) + remainderBy(firstRight, 3);
  const afterFirst = 32 - firstRemoved;
  const secondLeft = randomInteger(1, afterFirst - 1, context);
  const secondRight = afterFirst - secondLeft;
  const secondRemoved = remainderBy(secondLeft, 3) + remainderBy(secondRight, 3);
  const finalStalks = afterFirst - secondRemoved;
  return {
    value: finalStalks / 3,
    detail: `挂一后余三十二策；初揲左右余数合${firstRemoved}，再揲合${secondRemoved}，正策余${finalStalks}，三数得${finalStalks / 3}。`,
  };
}

function remainderBy(number, divisor) {
  return number % divisor || divisor;
}

function resolveTaixuanValues(inputs, context) {
  if (/录入/u.test(textValue(inputs.mode))) {
    const values = splitTokens(inputs.remainders);
    if (values.length !== 6) throw new Error("请依次录入六次余数。");
    if (values.some((value) => ![7, 8, 9].includes(value))) throw new Error("六次余数只能是七、八或九。");
    return values.map((value) => ({ value, detail: `录入本次余数${value}，换成玄数${value - 6}。` }));
  }
  return Array.from({ length: 6 }, () => simulateTaixuanCalculation(context));
}

function runTaixuan(inputs, context) {
  const calculations = resolveTaixuanValues(inputs, context);
  const values = calculations.map((entry) => entry.value);
  const digits = values.map((value) => value - 6);
  const [fang, zhou, bu, jia, kindDigit, levelDigit] = digits;
  const head = taixuanCorpus.heads.find((entry) => entry.digits.fang === fang
    && entry.digits.zhou === zhou && entry.digits.bu === bu && entry.digits.jia === jia);
  if (!head) throw new Error("六次余数没有定位到太玄首。");
  const praiseNumber = (kindDigit - 1) * 3 + levelDigit;
  const selectedPraise = head.praises.find((entry) => entry.number === praiseNumber);
  if (!selectedPraise) throw new Error("本首缺少对应赞辞。");
  const headExplanation = taixuanModernExplanations.heads[head.name];
  const praiseExplanation = taixuanModernExplanations.praises[`${head.name}-${praiseNumber}`];
  if (!headExplanation || !praiseExplanation) throw new Error("本首缺少对应现代解释。");
  const praisePosition = `${TAIXUAN_LAST_LEVEL[levelDigit - 1]}${TAIXUAN_LAST_KIND[kindDigit - 1]}`;
  return {
    stages: [
      { title: "虚三用策", detail: "三十六策先虚三，实际用三十三策；每一算都挂一、分二、以三搜策两次。" },
      ...calculations.map((entry, index) => ({ title: `第${index + 1}算`, detail: entry.detail })),
      { title: "定首取赞", detail: `前四算为${digits.slice(0, 4).join("、")}，定${head.name}首；后二算定${praisePosition}，取第${praiseNumber}赞。` },
    ],
    result: {
      title: `${head.tetragram} ${head.name}首 · ${selectedPraise.label}`,
      subtitle: `${head.name}首第${praiseNumber}赞，赞位为${praisePosition}。`,
      items: [
        resultItem("六次所得", values.join("、"), `换成玄数：${digits.join("、")}`),
        resultItem("四位", `方${fang}·州${zhou}·部${bu}·家${jia}`, `第${head.number}首：${head.name}`),
        resultItem("赞位", `${praisePosition} · 第${praiseNumber}赞`, selectedPraise.label),
      ],
    },
    passages: [
      passage("六算定首取赞", TAIXUAN_METHOD_ORIGINAL, "三十六策虚去三策，以三十三策作六算；每算挂一后中分，以三数余两次，最后得到七、八或九。", "《太玄经》“玄数”"),
      passage(`${head.name}首首辞`, head.statement, headExplanation, `《太玄经》${head.name}首`),
      passage(`${selectedPraise.label}赞辞与测曰`, `${selectedPraise.original}\n《测曰》${selectedPraise.measure}`, praiseExplanation, selectedPraise.source),
    ],
    analysis: {
      paragraphs: [
        analysisParagraph("定位", `六次所得依次为${values.join("、")}，所以落在${head.name}首${selectedPraise.label}，赞位是${praisePosition}。`),
        analysisParagraph("本次所取", praiseExplanation),
      ],
      direct: `${questionLead(inputs)}六算定到${head.name}首第${praiseNumber}赞。最直白地说：${praiseExplanation}原文没有另判吉凶。`,
    },
  };
}

function qianxuNameFor(first, second) {
  const low = Math.min(first, second);
  const high = Math.max(first, second);
  return QIANXU_BY_PAIR.get(`${low}-${high}`) ?? null;
}

function simulateQianxu(inputs, context) {
  const firstSplitLeft = randomInteger(2, 69, context);
  const firstCounted = firstSplitLeft - 1;
  const first = remainderBy(firstCounted, 10);
  const secondSplitLeft = randomInteger(1, 68, context);
  const secondCounted = 69 - secondSplitLeft;
  const second = remainderBy(secondCounted, 10);
  const low = Math.min(first, second);
  const high = Math.max(first, second);
  const polarity = first === second ? (first <= 5 ? "生纯" : "成纯") : first < second ? "阳" : "阴";
  return {
    first,
    second,
    details: [
      `七十五策虚五，用七十策；第一次分为左${firstSplitLeft}、右${70 - firstSplitLeft}，取左一挂右，揲左以十，余${first}。`,
      `合为七十策再分为左${secondSplitLeft}、右${70 - secondSplitLeft}，取右一挂左，揲右以十，余${second}。`,
    ],
    low,
    high,
    polarity,
    program: true,
  };
}

function completeQianxuChange(record, context) {
  if (Number.isInteger(record.change)) return record;
  const thirdSplitLeft = randomInteger(1, 69, context);
  const thirdSplitRight = 70 - thirdSplitLeft;
  const countRight = record.polarity === "阴" || record.polarity === "成纯";
  const counted = countRight ? thirdSplitRight : thirdSplitLeft;
  const change = remainderBy(counted, 7);
  return {
    ...record,
    change,
    details: [...record.details, `第三次合回七十策再分为左${thirdSplitLeft}、右${thirdSplitRight}；${countRight ? "置左、揲右" : "置右、揲左"}，所揲一侧以七数，余${change}。`],
  };
}

function resolveQianxuRecord(inputs, context) {
  if (/录入/u.test(textValue(inputs.mode))) {
    const values = splitTokens(inputs.record);
    if (values.length !== 3) throw new Error("请依次录入第一次十揲余数、第二次十揲余数和七揲余数三个数。");
    const first = integerInRange(values[0], 1, 10, "第一次十揲余数");
    const second = integerInRange(values[1], 1, 10, "第二次十揲余数");
    const change = integerInRange(values[2], 1, 7, "七揲余数");
    const low = Math.min(first, second);
    const high = Math.max(first, second);
    const polarity = first === second ? (first <= 5 ? "生纯" : "成纯") : first < second ? "阳" : "阴";
    return {
      first,
      second,
      change,
      low,
      high,
      polarity,
      details: [
        `第一次十揲录入余${first}。`,
        `第二次十揲录入余${second}。`,
        `七揲录入余${change}。`,
      ],
    };
  }
  return simulateQianxu(inputs, context);
}

function qianxuRulePassage() {
  return passage(
    "揲法与取占",
    "左為主右為客，先主後客者陽，先客後主者陰。陽則置右而揲左，陰則置左而揲右，生純置右，成純置左，揲之以七，所揲之餘為所得之變。元餘齊三者無變，皆不占；初上者事之始終，亦不占。",
    "前两次余数中，小数为主、大数为客；先得主为阳，先得客为阴。再按阴阳选择一侧以七数，余几就取第几变；元、余、齐以及初、上没有占辞。",
    "《潜虚》筮法",
  );
}

function runQianxu(inputs, context) {
  const record = resolveQianxuRecord(inputs, context);
  const name = qianxuNameFor(record.first, record.second);
  const entry = QIANXU_BY_NAME.get(name);
  if (!entry) throw new Error("两次十揲余数没有定位到《潜虚》名。");
  const sequence = record.first === record.second
    ? `${record.polarity}，不分阴阳`
    : record.polarity === "阳" ? "先主后客，属阳" : "先客后主，属阴";
  const baseStages = [
    { title: "虚五用七十", detail: "七十五策虚五，实际使用七十策。" },
    { title: "第一次十揲", detail: record.details[0] },
    { title: "第二次十揲", detail: record.details[1] },
    { title: "定主客与名", detail: `主数${record.low}、客数${record.high}，${sequence}，定为“${name}”。` },
  ];
  const baseItems = [
    resultItem("两次十揲", `${record.first}、${record.second}`, `主${record.low}·客${record.high}`),
    resultItem("主客次序", sequence, `名：${name}`),
  ];
  const nameExplanation = qianxuNameExplanation(name);
  const basePassages = [
    qianxuRulePassage(),
    passage(`${name}名义`, entry.definition, nameExplanation, entry.definitionSource),
  ];

  if (QIANXU_NO_CHANGE_NAMES.has(name) || !entry.divinable) {
    return {
      stages: [...baseStages, { title: "依例止占", detail: `${name}无变，原法规定不占，不再取七变。` }],
      result: {
        title: `${name} · 无变不占`,
        subtitle: `主${record.low}、客${record.high}定${name}；原法到此停止。`,
        items: [...baseItems, resultItem("变位", "无变", "元、余、齐三名不占")],
      },
      passages: basePassages,
      analysis: {
        paragraphs: [analysisParagraph("本次结果", `两次十揲定为${name}；《潜虚》明定元、余、齐三名无变，不能再套用其他名的变辞。`)],
        direct: `${questionLead(inputs)}定为${name}。${nameExplanation}按原法不占，这次不能据此判吉凶。`,
      },
    };
  }

  const completedRecord = completeQianxuChange(record, context);
  const position = QIANXU_POSITION_LABELS[completedRecord.change - 1];
  const variant = entry.variants.find((candidate) => candidate.position === completedRecord.change);
  if (!variant) throw new Error(`${name}缺少第${completedRecord.change}变原文。`);
  const variantExplanation = qianxuVariantExplanation(name, variant.position);
  if (completedRecord.change === 1 || completedRecord.change === 7 || !variant.divinable) {
    return {
      stages: [...baseStages, { title: "七揲取变", detail: completedRecord.details[2] }, { title: "依例止占", detail: `余${completedRecord.change}为${position}，原法规定初、上不占。` }],
      result: {
        title: `${name} · ${position}不占`,
        subtitle: `${sequence}；七揲余${completedRecord.change}，落在${position}。`,
        items: [...baseItems, resultItem("变位", position, "初、上不占")],
      },
      passages: [
        ...basePassages,
        passage(`${name}${position}变`, variant.original, variantExplanation, variant.source),
      ],
      analysis: {
        paragraphs: [analysisParagraph("本次结果", `七揲余${completedRecord.change}，落在${name}${position}；原法明确初、上不占。`)],
        direct: `${questionLead(inputs)}落在${name}${position}。${variantExplanation}按原法不占，这次不能据此判吉凶。`,
      },
    };
  }

  const judgment = completedRecord.polarity === "阴" ? variant.hidden : variant.visible;
  const field = completedRecord.polarity === "阴" ? "幽" : "显";
  const direct = QIANXU_DIRECT[judgment] ?? `此变判为${judgment}，按原文处理。`;
  return {
    stages: [
      ...baseStages,
      { title: "七揲取变", detail: completedRecord.details[2] },
      { title: "按显幽取占", detail: `${completedRecord.polarity === "阴" ? "阴用幽" : "阳与纯用显"}，${name}${position}的${field}判为“${judgment}”。` },
    ],
    result: {
      title: `${name} · ${position}变 · ${judgment}`,
      subtitle: `${sequence}；七揲余${completedRecord.change}，${field}辞判为${judgment}。`,
      items: [
        ...baseItems,
        resultItem("变位", `${position}（余${completedRecord.change}）`, variant.label),
        resultItem("所用判辞", `${field}·${judgment}`, completedRecord.polarity === "阴" ? `显为${variant.visible}，阴取幽为${variant.hidden}` : `显为${variant.visible}`),
      ],
    },
    passages: [
      ...basePassages,
      passage(`${name}${position}变`, variant.original, variantExplanation, variant.source),
    ],
    analysis: {
      paragraphs: [
        analysisParagraph("怎么定出来", `前两次余数为${completedRecord.first}、${completedRecord.second}，定${name}，${sequence}；七揲余${completedRecord.change}，取${position}变。`),
        analysisParagraph("怎么判断", `${completedRecord.polarity === "阴" ? "本次属阴，用幽；" : "本次用显；"}${name}${position}判为${judgment}。${direct}`),
      ],
      direct: `${questionLead(inputs)}得到${name}${position}。${variantExplanation}本次${completedRecord.polarity === "阴" ? "属阴，取幽" : "取显"}，判为${judgment}。`,
    },
  };
}

function resolveLingqiState(inputs, context) {
  if (/录入/u.test(textValue(inputs.mode))) {
    return {
      upper: integerInRange(inputs.upper, 0, 4, "上棋字面数"),
      middle: integerInRange(inputs.middle, 0, 4, "中棋字面数"),
      lower: integerInRange(inputs.lower, 0, 4, "下棋字面数"),
      casts: null,
    };
  }
  const casts = Array.from({ length: 12 }, () => randomUnit(context) >= 0.5);
  return {
    upper: casts.slice(0, 4).filter(Boolean).length,
    middle: casts.slice(4, 8).filter(Boolean).length,
    lower: casts.slice(8, 12).filter(Boolean).length,
    casts,
  };
}

function runLingqi(inputs, context) {
  const state = resolveLingqiState(inputs, context);
  const stateKey = `${state.upper}${state.middle}${state.lower}`;
  const entry = LINGQI_BY_STATE.get(stateKey);
  if (!entry) throw new Error("三组棋数没有对应的灵棋卦。");
  const modern = lingqiModernExplanations.cases[String(entry.number)];
  if (!modern) throw new Error(`第${entry.number}卦缺少现代解释。`);
  const castDetail = state.casts
    ? `十二枚棋逐枚落定：上组${state.upper}枚、中组${state.middle}枚、下组${state.lower}枚露出字面。`
    : `实物记录为上${state.upper}、中${state.middle}、下${state.lower}。`;
  return {
    stages: [
      { title: "分列十二棋", detail: "上、中、下各四枚，共十二枚，逐枚掷出后只数字面朝上的枚数。" },
      { title: "上棋落定", detail: state.casts ? `前四枚逐一投出，字面数为${state.upper}。` : `录入上棋字面数${state.upper}。` },
      { title: "中棋落定", detail: state.casts ? `中四枚逐一投出，字面数为${state.middle}。` : `录入中棋字面数${state.middle}。` },
      { title: "下棋落定", detail: state.casts ? `末四枚逐一投出，字面数为${state.lower}。` : `录入下棋字面数${state.lower}。` },
      { title: "按三位查卦", detail: `${castDetail}三位合成${stateKey}，对应第${entry.number}卦${entry.name}。` },
    ],
    result: {
      title: `第${entry.number}卦 · ${entry.name}`,
      subtitle: `${entry.figure}；${entry.note}。`,
      items: [
        resultItem("三组字面数", `上${state.upper}·中${state.middle}·下${state.lower}`, `状态码${stateKey}`),
        resultItem("卦象", entry.figure, entry.note),
      ],
    },
    passages: [
      passage("象曰", entry.image, modern.image, entry.source),
      passage("古注", entry.commentary, modern.commentary, entry.source),
      passage("占诗", entry.poem, modern.poem, entry.source),
    ],
    analysis: {
      paragraphs: [
        analysisParagraph("棋局", `十二棋得到上${state.upper}、中${state.middle}、下${state.lower}，固定对应${entry.name}，不是另行抽取卦名。`),
        analysisParagraph("卦意", `${modern.image}${modern.commentary}`),
      ],
      direct: `${questionLead(inputs)}得到${entry.name}，就是“${entry.figure}”。最直白地说：${modern.image}`,
    },
  };
}

function runXiaoliuren(inputs) {
  const calendar = parseGregorianDateTime(inputs["cast-time"]);
  const month = calendar.lunar.month;
  const day = calendar.lunar.day;
  const hourIndex = HOURS.indexOf(calendar.hourBranch);
  const monthIndex = (month - 1) % 6;
  const dayIndex = (monthIndex + day - 1) % 6;
  const finalIndex = (dayIndex + hourIndex) % 6;
  const entry = XIAOLIUREN[finalIndex];
  const monthPlace = XIAOLIUREN[monthIndex].name;
  const dayPlace = XIAOLIUREN[dayIndex].name;
  return {
    stages: [
      { title: "公历换定农历", detail: `${calendar.gregorianLabel}换得${calendar.lunarLabel}。` },
      { title: "从月下起日", detail: `正月从大安起，顺数到农历${month}月，月位在${monthPlace}。` },
      { title: "月上起初一", detail: `从${monthPlace}把初一定在本位，再顺数到${day}日，日位在${dayPlace}。` },
      { title: "日上起子时", detail: `从${dayPlace}起子时，顺数到${HOURS[hourIndex]}时。` },
      { title: "时位落课", detail: `最终落在${entry.name}，由${entry.spirit}主事。` },
    ],
    result: {
      title: `${entry.name} · ${entry.spirit}主事`,
      subtitle: `${calendar.gregorianLabel}，换得${calendar.lunarLabel}，顺数落在${entry.name}。`,
      items: [
        resultItem("公历时间", calendar.gregorianLabel),
        resultItem("农历与时辰", calendar.lunarLabel),
        resultItem("月位", monthPlace, `农历${month}月`),
        resultItem("日位", dayPlace, `农历${day}日`),
        resultItem("时位", entry.name, `${entry.spirit}主事`),
      ],
    },
    passages: [
      passage("起课法", "六壬課從月下起日，日上起時。一大安，二留連，三速喜，四赤口，五小吉，六空亡。", "先由月份定起点，再从月位数日期，最后从日位数时辰；六位始终按固定次序循环。", "《多能鄙事》卷八“小六壬课时”"),
      passage(`${entry.name}占辞`, entry.text, XIAOLIUREN_DIRECT[entry.name], "《多能鄙事》卷八“小六壬课时”"),
    ],
    analysis: {
      paragraphs: [
        analysisParagraph("落课", `月位${monthPlace}，日位${dayPlace}，再数到${HOURS[hourIndex]}时，落在${entry.name}。`),
        analysisParagraph("占辞", `原书说：“${entry.text}”${XIAOLIUREN_DIRECT[entry.name]}`),
      ],
      direct: `${questionLead(inputs)}落在${entry.name}。最直白地说：${XIAOLIUREN_DIRECT[entry.name]}`,
    },
  };
}

function resolveJiaobei(inputs, context) {
  if (/录入/u.test(textValue(inputs.mode))) {
    const result = textValue(inputs.result);
    if (!["一俯一仰", "两面皆俯", "两面皆仰"].includes(result)) throw new Error("请选择实物杯珓结果。");
    return { result, faces: result === "一俯一仰" ? ["俯", "仰"] : result === "两面皆俯" ? ["俯", "俯"] : ["仰", "仰"] };
  }
  const faces = [randomUnit(context) < 0.5 ? "俯" : "仰", randomUnit(context) < 0.5 ? "俯" : "仰"];
  return { faces, result: faces[0] === faces[1] ? `两面皆${faces[0]}` : "一俯一仰" };
}

function runJiaobei(inputs, context) {
  const cast = resolveJiaobei(inputs, context);
  const isRecordedGood = cast.result === "一俯一仰";
  const title = isRecordedGood ? "一俯一仰 · 吉示" : `${cast.result} · 原书未载判辞`;
  const direct = isRecordedGood
    ? "直白地说：按所据原文，本次一俯一仰属于书中所称圣珓，可作为所问事项的吉示。"
    : "直白地说：这次结果不在所据原书明载的吉示内，不能据此判允或不允。";
  return {
    stages: [
      { title: "陈述所问", detail: textValue(inputs.question) ? `所问为“${textValue(inputs.question)}”。` : "在心中确定一件可以明确回答的事。" },
      { title: "掷第一珓", detail: `第一枚落为${cast.faces[0]}面。` },
      { title: "掷第二珓", detail: `第二枚落为${cast.faces[1]}面。` },
      { title: "合看俯仰", detail: `两枚合成“${cast.result}”。` },
    ],
    result: {
      title,
      subtitle: `第一枚${cast.faces[0]}、第二枚${cast.faces[1]}。`,
      items: [
        resultItem("第一枚", `${cast.faces[0]}面`, "杯珓落地后的朝向"),
        resultItem("第二枚", `${cast.faces[1]}面`, "杯珓落地后的朝向"),
        resultItem("组合", cast.result, isRecordedGood ? "原书明载为吉" : "所据原书未载判辞"),
      ],
    },
    passages: [
      passage("卜珓", "高辛廟有竹桮筊，以一俯一仰為聖筊。", "高辛庙用竹制杯珓，一枚俯、一枚仰时，称为圣珓，也就是得到吉示。", "《石林燕语》卷一"),
      passage("杯珓之制", "後世問卜於神，有器名杯珓者，以兩蚌殼投空擲地，觀其俯仰，以斷休咎。", "杯珓用两片蚌壳一类的器物，掷地后看两片的俯仰组合来判断。", "《演繁露》卷三“卜教”"),
    ],
    analysis: {
      paragraphs: [analysisParagraph("本次结果", `${cast.result}。${direct}`)],
      direct: `${questionLead(inputs)}${direct}`,
    },
  };
}

function runLingqian(inputs, context) {
  const programMode = !/录入/u.test(textValue(inputs.mode));
  const enteredNumber = Number(inputs.number);
  if (!programMode && (!Number.isInteger(enteredNumber) || enteredNumber < 1 || enteredNumber > 100)) {
    throw new Error("签号必须是一至一百的整数。");
  }
  const number = programMode ? randomInteger(1, 100, context) : enteredNumber;
  const sign = guandiCorpus.signs.find((entry) => entry.number === number);
  if (!sign) throw new Error("没有找到对应签文。");
  const explanationKey = sign.sections["解曰"] ? "解曰" : "东坡解";
  const explanation = sign.sections["解曰"] || sign.sections["東坡解"];
  const modern = guandiModernExplanations.explanations[String(number)];
  if (!modern) throw new Error("没有找到对应签文的现代解释。");
  const allusion = sign.allusion || "原签未题典故";
  return {
    stages: [
      { title: "净筒定问", detail: textValue(inputs.question) ? `所问为“${textValue(inputs.question)}”。` : "在心中只定一件所问之事。" },
      { title: "百签同筒", detail: programMode ? "一百支签同置筒中，不预先排除任何签号。" : "按现实抽签结果录入签号。" },
      { title: "签支落定", detail: programMode ? `摇出第${number}签。` : `录入第${number}签。` },
      { title: "查定签诗", detail: `第${number}签对应“${sign.header}”，典故为“${allusion}”。` },
    ],
    result: {
      title: `第${number}签 · ${sign.header}`,
      subtitle: allusion,
      items: [
        resultItem("签号", `第${number}签`, sign.header),
        resultItem("典故", allusion, "按签号查得"),
      ],
    },
    passages: [
      passage("签诗", sign.poem, modern.poemExplanation, sign.source),
      passage(explanationKey, explanation, modern.modernExplanation, sign.source),
    ],
    analysis: {
      paragraphs: [
        analysisParagraph("这支签", `本次为第${number}签，签题为“${sign.header}”，典故是“${allusion}”。`),
      ],
      direct: `${questionLead(inputs)}抽到第${number}签。最直白地说：${modern.modernExplanation}`,
    },
  };
}

export const QUESTION_IMPLEMENT_ENGINES = Object.freeze({
  "najia-liuyao": HUOZHULIN_ENGINE,
  taixuan: Object.freeze({ run: runTaixuan }),
  qianxu: Object.freeze({ run: runQianxu }),
  lingqi: Object.freeze({ run: runLingqi }),
  xiaoliuren: Object.freeze({ run: runXiaoliuren }),
  jiaobei: Object.freeze({ run: runJiaobei }),
  zhancha: ZHANCHA_ENGINE,
  lingqian: Object.freeze({ run: runLingqian }),
});

export const QUESTION_IMPLEMENT_INTERNALS = Object.freeze({
  qianxuNameFor,
  runQianxu,
  runTaixuan,
});
