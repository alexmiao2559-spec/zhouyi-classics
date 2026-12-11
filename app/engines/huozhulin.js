import classicExplanations from "../data/classic-explanations.json" with { type: "json" };
import zhouyi from "../data/zhouyi.json" with { type: "json" };

import { BRANCH_ELEMENTS, HEXAGRAMS_BY_BITS, TRIGRAMS } from "../data/question-implements-data.js";
import { solarTermTimestamp } from "./calendar.js";

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const SPIRITS = ["青龙", "朱雀", "勾陈", "螣蛇", "白虎", "玄武"];
const SPIRIT_START = Object.freeze({ 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 });
const GENERATES = Object.freeze({ 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" });
const CONTROLS = Object.freeze({ 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" });
const LINE_ORDINALS = ["初", "二", "三", "四", "五", "上"];
const COUNT_ORDINALS = ["一", "二", "三", "四", "五", "六"];
const RANK_NAMES = ["本宫", "一世", "二世", "三世", "四世", "五世", "游魂", "归魂"];
const WORLD_LINES = [6, 1, 2, 3, 4, 5, 4, 3];
const LINE_TYPES = Object.freeze({
  6: { name: "老阴", bit: "0", moving: true },
  7: { name: "少阳", bit: "1", moving: false },
  8: { name: "少阴", bit: "0", moving: false },
  9: { name: "老阳", bit: "1", moving: true },
});

const MONTH_BOUNDARIES = [
  { term: 0, branchIndex: 1, name: "小寒" },
  { term: 2, branchIndex: 2, name: "立春" },
  { term: 4, branchIndex: 3, name: "惊蛰" },
  { term: 6, branchIndex: 4, name: "清明" },
  { term: 8, branchIndex: 5, name: "立夏" },
  { term: 10, branchIndex: 6, name: "芒种" },
  { term: 12, branchIndex: 7, name: "小暑" },
  { term: 14, branchIndex: 8, name: "立秋" },
  { term: 16, branchIndex: 9, name: "白露" },
  { term: 18, branchIndex: 10, name: "寒露" },
  { term: 20, branchIndex: 11, name: "立冬" },
  { term: 22, branchIndex: 0, name: "大雪" },
];

const HEXAGRAM_BY_NUMBER = new Map(zhouyi.hexagrams.map((hexagram) => [hexagram.number, hexagram]));
const PALACE_BY_BITS = buildPalaceTable();

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function textValue(value) {
  return value == null ? "" : String(value).trim();
}

function resolveMode(value) {
  const text = textValue(value);
  if (text === "程序摇钱六次" || /程序.*摇钱/u.test(text)) return "program";
  if (text === "逐爻录入" || /逐爻.*录入/u.test(text)) return "manual";
  throw new RangeError("起卦方式必须选择程序摇钱六次或逐爻录入。");
}

function parseManualValues(value) {
  const tokens = Array.isArray(value)
    ? value.map(String)
    : textValue(value).split(/[\s,，、;；|｜]+/u).filter(Boolean);
  if (tokens.length !== 6) throw new RangeError("六爻记录必须自下而上完整输入六次结果。");
  if (tokens.some((token) => !/^[6789]$/u.test(token))) {
    throw new RangeError("每次结果只能是六、七、八或九。");
  }
  return tokens.map(Number);
}

function validatedRandom(context) {
  const random = typeof context?.random === "function" ? context.random : Math.random;
  const value = Number(random());
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("随机函数必须返回大于等于零且小于一的数。");
  }
  return value;
}

function castCoins(context) {
  const rows = Array.from({ length: 6 }, () => Array.from({ length: 3 }, () => {
    const back = validatedRandom(context) >= 0.5;
    return Object.freeze({ face: back ? "背" : "字", value: back ? 3 : 2 });
  }));
  return {
    coinThrows: Object.freeze(rows.map((row) => Object.freeze(row))),
    values: Object.freeze(rows.map((row) => row.reduce((sum, coin) => sum + coin.value, 0))),
  };
}

function resolveCast(inputs, context) {
  const mode = resolveMode(inputs?.["input-mode"] ?? inputs?.inputMode);
  if (mode === "manual") {
    return { mode, values: Object.freeze(parseManualValues(inputs?.lines)), coinThrows: Object.freeze([]) };
  }
  return { mode, ...castCoins(context) };
}

function dateTimePartsFromNow(context) {
  const nowFunction = typeof context?.now === "function" ? context.now : () => new Date();
  const date = nowFunction();
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError("当前时间无效。");
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

function parseCastTime(value, context) {
  const text = textValue(value);
  const parts = text ? parseDateTimeText(text) : dateTimePartsFromNow(context);
  const timestamp = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - 8 * 3600000;
  return { ...parts, timestamp, text: formatCastTime(parts) };
}

function parseDateTimeText(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/u.exec(text);
  if (!match) throw new RangeError("问事时间必须使用YYYY-MM-DDTHH:MM格式。");
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute));
  const valid = check.getUTCFullYear() === parts.year
    && check.getUTCMonth() + 1 === parts.month
    && check.getUTCDate() === parts.day
    && check.getUTCHours() === parts.hour
    && check.getUTCMinutes() === parts.minute;
  if (!valid) throw new RangeError("问事时间不存在。");
  return parts;
}

function formatCastTime(parts) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`;
}

function monthBoundary(timestamp, year) {
  const candidates = [
    { ...MONTH_BOUNDARIES.at(-1), timestamp: solarTermTimestamp(year - 1, 22) },
    ...MONTH_BOUNDARIES.map((boundary) => ({ ...boundary, timestamp: solarTermTimestamp(year, boundary.term) })),
  ].filter((boundary) => boundary.timestamp <= timestamp);
  return candidates.reduce((latest, boundary) => boundary.timestamp > latest.timestamp ? boundary : latest);
}

function julianDayNumber(parts) {
  const a = Math.floor((14 - parts.month) / 12);
  const year = parts.year + 4800 - a;
  const month = parts.month + 12 * a - 3;
  return parts.day + Math.floor((153 * month + 2) / 5) + 365 * year + Math.floor(year / 4)
    - Math.floor(year / 100) + Math.floor(year / 400) - 32045;
}

function calendarFor(castTime) {
  const dayIndex = mod(julianDayNumber(castTime) + 49, 60);
  const dayStem = STEMS[dayIndex % 10];
  const dayBranch = BRANCHES[dayIndex % 12];
  const boundary = monthBoundary(castTime.timestamp, castTime.year);
  return Object.freeze({
    castTime: castTime.text,
    monthBranch: BRANCHES[boundary.branchIndex],
    monthBoundary: boundary.name,
    dayStem,
    dayBranch,
    dayPillar: `${dayStem}${dayBranch}`,
  });
}

function toggle(bits, positions) {
  const changed = [...bits];
  for (const position of positions) changed[position] = changed[position] === "1" ? "0" : "1";
  return changed.join("");
}

function buildPalaceTable() {
  const table = {};
  for (const [baseBits, trigram] of Object.entries(TRIGRAMS)) {
    let bits = `${baseBits}${baseBits}`;
    const sequence = [bits];
    for (const position of [0, 1, 2, 3, 4]) {
      bits = toggle(bits, [position]);
      sequence.push(bits);
    }
    bits = toggle(bits, [3]);
    sequence.push(bits);
    bits = toggle(bits, [0, 1, 2]);
    sequence.push(bits);

    sequence.forEach((hexagramBits, rank) => {
      const worldLine = WORLD_LINES[rank];
      table[hexagramBits] = Object.freeze({
        name: trigram.name,
        element: trigram.element,
        rank,
        rankName: RANK_NAMES[rank],
        worldLine,
        responseLine: worldLine > 3 ? worldLine - 3 : worldLine + 3,
      });
    });
  }
  if (Object.keys(table).length !== 64) throw new Error("八宫卦表没有覆盖六十四卦。");
  return Object.freeze(table);
}

function relativeFor(branchElement, palaceElement) {
  if (branchElement === palaceElement) return "兄弟";
  if (GENERATES[branchElement] === palaceElement) return "父母";
  if (GENERATES[palaceElement] === branchElement) return "子孙";
  if (CONTROLS[branchElement] === palaceElement) return "官鬼";
  if (CONTROLS[palaceElement] === branchElement) return "妻财";
  throw new Error(`无法判断${branchElement}与${palaceElement}的六亲关系。`);
}

function hexagramFor(bits) {
  const indexed = HEXAGRAMS_BY_BITS[bits];
  if (!indexed) throw new Error(`六爻阴阳${bits}没有对应卦。`);
  const [number, name, symbol] = indexed;
  const source = HEXAGRAM_BY_NUMBER.get(number);
  if (!source) throw new Error(`《周易》原文中缺少第${number}卦。`);
  return Object.freeze({ number, name, symbol, bits, source });
}

function lineRoles(position, palace) {
  if (position === palace.worldLine) return "世爻";
  if (position === palace.responseLine) return "应爻";
  return "";
}

function installLines(values, bits, palace, calendar) {
  const lower = TRIGRAMS[bits.slice(0, 3)];
  const upper = TRIGRAMS[bits.slice(3, 6)];
  if (!lower || !upper) throw new Error("上下卦无法装纳甲。");
  const naJia = [...lower.inner, ...upper.outer];
  const spiritStart = SPIRIT_START[calendar.dayStem];

  return Object.freeze(values.map((value, index) => {
    const type = LINE_TYPES[value];
    const stem = naJia[index].slice(0, 1);
    const branch = naJia[index].slice(1);
    const element = BRANCH_ELEMENTS[branch];
    return Object.freeze({
      position: index + 1,
      ordinal: LINE_ORDINALS[index],
      value,
      type: type.name,
      bit: type.bit,
      moving: type.moving,
      naJia: naJia[index],
      stem,
      branch,
      element,
      relative: relativeFor(element, palace.element),
      spirit: SPIRITS[mod(spiritStart + index, 6)],
      role: lineRoles(index + 1, palace),
      monthMarker: branch === calendar.monthBranch,
      dayMarker: branch === calendar.dayBranch,
    });
  }));
}

function movingText(positions) {
  return positions.length ? `第${positions.map((position) => COUNT_ORDINALS[position - 1]).join("、")}爻` : "无动爻";
}

function lineDetail(line) {
  const markers = [line.role, line.monthMarker ? "临月建" : "", line.dayMarker ? "临日辰" : ""].filter(Boolean);
  const suffix = markers.length ? `·${markers.join("·")}` : "";
  return `${line.ordinal}爻：${line.naJia}${line.element}·${line.relative}·${line.spirit}·${line.type}（${line.value}）${suffix}`;
}

function fixedFirePearlPassage() {
  return Object.freeze({
    title: "六亲根源",
    original: "卦定根源，六亲为主；又究旁通，五行而取。",
    explanation: "先按本卦归属的八宫定五行，再看每爻纳入的干支五行与宫五行怎样生克，由此安父母、兄弟、子孙、妻财、官鬼。",
    source: "《火珠林》“六亲根源”",
  });
}

function zhouyiPassage(hexagram, sourcePassage, title, location) {
  const explanation = classicExplanations.passages[sourcePassage.passage_id];
  if (!explanation) throw new Error(`${sourcePassage.passage_id}缺少解释。`);
  return Object.freeze({
    title,
    original: sourcePassage.original_text,
    explanation,
    source: `《周易》${hexagram.name}卦·${location}`,
  });
}

function buildPassages(primary, changed, movingPositions) {
  const passages = [
    fixedFirePearlPassage(),
    zhouyiPassage(primary, primary.source.judgment, `${primary.name}卦卦辞`, "卦辞"),
  ];
  for (const position of movingPositions) {
    const line = primary.source.lines[position - 1];
    passages.push(zhouyiPassage(primary, line, `${primary.name}卦${line.label}`, line.label));
  }
  if (movingPositions.length) {
    passages.push(zhouyiPassage(changed, changed.source.judgment, `之卦${changed.name}卦辞`, "卦辞"));
  }
  return Object.freeze(passages);
}

function directConclusion(question, primary, changed, movingPositions) {
  const subject = question || "所问之事";
  const primaryMeaning = classicExplanations.passages[primary.source.judgment.passage_id];
  if (!movingPositions.length) {
    return `直白说，你问的“${subject}”得到${primary.name}卦，没有动爻；这卦说的是：${primaryMeaning}`;
  }
  const lineMeanings = movingPositions.map((position) => {
    const line = primary.source.lines[position - 1];
    const meaning = classicExplanations.passages[line.passage_id].replace(/[。！？；]+$/u, "");
    return `${line.label}说${meaning}`;
  }).join("；");
  const changedMeaning = classicExplanations.passages[changed.source.judgment.passage_id];
  return `直白说，你问的“${subject}”得到${primary.name}卦，${movingText(movingPositions)}在变；${lineMeanings}；变成${changed.name}卦后，接着看：${changedMeaning}`;
}

function stageForLine(line, coins, manual) {
  const prefix = manual ? "录入" : `${coins.map((coin) => coin.face).join("、")}，合计`;
  return Object.freeze({
    title: `第${COUNT_ORDINALS[line.position - 1]}爻`,
    detail: `${prefix}${line.value}，定为${line.type}${line.moving ? "，这是动爻" : ""}。`,
  });
}

export function runHuozhulin(inputs = {}, context = {}) {
  const cast = resolveCast(inputs, context);
  const castTime = parseCastTime(inputs?.["cast-time"] ?? inputs?.castTime, context);
  const calendar = calendarFor(castTime);
  const bits = cast.values.map((value) => LINE_TYPES[value].bit).join("");
  const movingPositions = Object.freeze(cast.values.flatMap((value, index) => LINE_TYPES[value].moving ? [index + 1] : []));
  const changedBits = toggle(bits, movingPositions.map((position) => position - 1));
  const primary = hexagramFor(bits);
  const changed = hexagramFor(changedBits);
  const palace = PALACE_BY_BITS[bits];
  if (!palace) throw new Error(`${primary.name}卦没有八宫归属。`);
  const lines = installLines(cast.values, bits, palace, calendar);
  const question = textValue(inputs?.question);
  const passages = buildPassages(primary, changed, movingPositions);
  const installed = [...lines].reverse().map(lineDetail).join("；");
  const stages = Object.freeze([
    Object.freeze({ title: "定月建与日辰", detail: `${castTime.text}在${calendar.monthBoundary}后，月建为${calendar.monthBranch}月；日辰为${calendar.dayPillar}，六神从${lines[0].spirit}起。` }),
    ...lines.map((line, index) => stageForLine(line, cast.coinThrows[index] ?? [], cast.mode === "manual")),
    Object.freeze({ title: "定本卦与动爻", detail: `六爻自下而上为${cast.values.join("、")}，得到${primary.symbol}${primary.name}卦；${movingText(movingPositions)}${movingPositions.length ? `变为${changed.symbol}${changed.name}卦` : ""}。` }),
    Object.freeze({ title: "装纳甲、六亲与世应", detail: `${primary.name}卦属${palace.name}宫${palace.element}，为${palace.rankName}卦；世在${LINE_ORDINALS[palace.worldLine - 1]}爻，应在${LINE_ORDINALS[palace.responseLine - 1]}爻。` }),
  ]);

  return {
    stages,
    result: {
      title: `${primary.symbol} ${primary.name}卦`,
      subtitle: `${palace.name}宫${palace.rankName}｜${movingText(movingPositions)}${movingPositions.length ? `｜之卦${changed.symbol}${changed.name}` : ""}`,
      items: [
        { label: "本卦", value: `第${primary.number}卦·${primary.symbol}${primary.name}` },
        { label: "动爻", value: movingText(movingPositions) },
        { label: "之卦", value: movingPositions.length ? `第${changed.number}卦·${changed.symbol}${changed.name}` : "本次无变卦" },
        { label: "宫属", value: `${palace.name}宫（${palace.element}）·${palace.rankName}`, detail: `世在${LINE_ORDINALS[palace.worldLine - 1]}爻，应在${LINE_ORDINALS[palace.responseLine - 1]}爻。` },
        { label: "月建", value: `${calendar.monthBranch}月`, detail: `以${calendar.monthBoundary}为本月节界。` },
        { label: "日辰", value: `${calendar.dayPillar}日`, detail: `${calendar.dayStem}日初爻从${lines[0].spirit}起排六神。` },
        { label: "六爻装卦", value: "自上而下列爻", detail: installed },
      ],
    },
    passages,
    analysis: {
      paragraphs: [
        { title: "卦象", text: movingPositions.length ? `本卦是${primary.name}，${movingText(movingPositions)}发动，变为${changed.name}。` : `本卦是${primary.name}，六爻都不动。` },
        { title: "世应", text: `${primary.name}归${palace.name}宫，宫属${palace.element}；世爻在${LINE_ORDINALS[palace.worldLine - 1]}爻，应爻在${LINE_ORDINALS[palace.responseLine - 1]}爻；六亲与六神已经逐爻列明。` },
        { title: "原文落点", text: movingPositions.length ? `先看${primary.name}卦卦辞，再逐条看${movingPositions.map((position) => primary.source.lines[position - 1].label).join("、")}，最后以${changed.name}卦卦辞参看变化后的情形。` : `本次没有动爻，直接看${primary.name}卦卦辞。` },
      ],
      direct: directConclusion(question, primary, changed, movingPositions),
    },
    record: Object.freeze({
      mode: cast.mode,
      values: cast.values,
      coinThrows: cast.coinThrows,
      primary: Object.freeze({ number: primary.number, name: primary.name, symbol: primary.symbol, bits: primary.bits }),
      changed: Object.freeze({ number: changed.number, name: changed.name, symbol: changed.symbol, bits: changed.bits }),
      movingPositions,
      palace,
      calendar,
      lines,
    }),
  };
}

export const HUOZHULIN_ENGINE = Object.freeze({ run: runHuozhulin });
