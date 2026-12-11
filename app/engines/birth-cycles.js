import {
  gregorianToLunar,
  hourBranchIndex,
  lunarToGregorian,
  parseClockTime as parseTime,
  parseGregorianDate,
  solarTermTimestamp,
} from "./calendar.js";

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const STEM_ELEMENTS = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
const GENERATES = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const CONTROLS = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };
const JIAZI = Array.from({ length: 60 }, (_, index) => `${STEMS[index % 10]}${BRANCHES[index % 12]}`);

const HIDDEN_STEMS = {
  子: ["癸"],
  丑: ["己", "癸", "辛"],
  寅: ["甲", "丙", "戊"],
  卯: ["乙"],
  辰: ["戊", "乙", "癸"],
  巳: ["丙", "戊", "庚"],
  午: ["丁", "己"],
  未: ["己", "丁", "乙"],
  申: ["庚", "壬", "戊"],
  酉: ["辛"],
  戌: ["戊", "辛", "丁"],
  亥: ["壬", "甲"],
};

const NAYIN_ELEMENTS = [
  "金", "火", "木", "土", "金", "火", "水", "土", "金", "木",
  "水", "土", "火", "木", "水", "金", "火", "木", "土", "金",
  "火", "水", "土", "金", "木", "水", "土", "火", "木", "水",
];

const JIE_BOUNDARIES = [
  { term: 0, branch: 1, name: "小寒" },
  { term: 2, branch: 2, name: "立春" },
  { term: 4, branch: 3, name: "惊蛰" },
  { term: 6, branch: 4, name: "清明" },
  { term: 8, branch: 5, name: "立夏" },
  { term: 10, branch: 6, name: "芒种" },
  { term: 12, branch: 7, name: "小暑" },
  { term: 14, branch: 8, name: "立秋" },
  { term: 16, branch: 9, name: "白露" },
  { term: 18, branch: 10, name: "寒露" },
  { term: 20, branch: 11, name: "立冬" },
  { term: 22, branch: 0, name: "大雪" },
];

const LUNAR_MONTH_DISPLAY = ["", "正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];

const YANQIN_BIRDS = {
  子: ["鼠", "蝠", "燕"],
  丑: ["牛", "獬", "龟"],
  寅: ["虎", "狸", "豹"],
  卯: ["兔", "狐", "貉"],
  辰: ["龙", "蛟", "鲸"],
  巳: ["蛇", "鳝", "蚓"],
  午: ["马", "鹿", "獐"],
  未: ["羊", "鹰", "犴"],
  申: ["猴", "猿", "猱"],
  酉: ["鸡", "乌", "雉"],
  戌: ["豺", "狼", "狗"],
  亥: ["猪", "㺄", "熊"],
};

const YANQIN_TRANSFORMS = [
  "宝瓶", "獬草木", "尾火虎", "兔宫", "鲸", "鳝", "双锋", "羊雕", "猿", "鸟",
  "奎狼", "花木", "鼠", "旱田", "狸", "雷门貉", "龙", "巴蟒", "鹿", "黑道",
  "弓箭", "凤阁", "火坡火窑", "猪", "蟠泥蝠", "泥龟", "剑锋", "弩弓", "瀑水", "蚯蚓",
  "杖竿", "木犴", "猴门", "昴鸡", "豺", "熊", "剑锋", "石田牛", "豹箕", "狐",
  "蛟", "花木", "天河马", "明方", "操弓", "土胃", "娄金狗", "天庭", "燕", "黑道江水",
  "平林", "茂林", "火冈", "蛇汤", "獐穴", "鹰", "刀砧", "砧", "黑犬坡道", "大海壁㺄",
];

const YANQIN_BRANCH_VERSES = {
  子: "甲子宝瓶，丙子鼠，戊子蟠泥蝠同处，庚子剑锋，壬子燕，学者潜心从此玩。",
  丑: "乙獬草木，丁旱田，己丑之泥龟主焉，辛丑石田牛蜈蚣，癸丑黑道江水洪。",
  寅: "甲寅花木曰平林，丙寅尾火虎宫亲，戊狸土山，庚剑锋，壬寅庙位豹箕行。",
  卯: "乙卯茂林，丁兔宫，己卯雷门貉与同，辛卯剑锋为弩弓，癸卯狐拟向此中。",
  辰: "甲辰蛟兮，丙火冈，戊鲸屭赑，庚龙翔，壬辰瀑水为月殿，造化细推方可见。",
  巳: "乙巳花木蟠蚁衔，丁巳蛇汤，己巳鳝连，辛巳巴蟒又剑锋，癸巳谓之蚯蚓宫。",
  午: "甲午花木与杖竿，丙午天河马共安，戊午獐穴，庚双锋，壬午见鹿为本宫。",
  未: "乙未木犴，丁明方，己未鹰，辛未羊雕当，癸未黑道如夜间，术士须当仔细看。",
  申: "甲申弓箭，丙猴门，戊申操弓，庚刀砧，壬申猿兮遇打猎，走兽逢之凶必得。",
  酉: "乙酉凤阁为戈竿，丁酉原是昴鸡关，己酉土胃，辛酉砧，癸酉鸟兮本庙门。",
  戌: "甲戌奎狼不须辨，丙戌火坡火窑灿，戊戌豺兮，庚戌娄金狗，壬戌黑犬坡道走。",
  亥: "乙亥花木正发生，丁亥猪兮，己亥熊，辛亥位上是天庭，癸亥为大海壁㺄宫。",
};

const YANQIN_TOTAL_ENTRIES = [
  "甲子水草、溪水、湖野、鼠穴、丧车", "乙丑苗稼、穰草、田野、獬宫", "丙寅焚山、火窑、虎穴", "丁卯焚林、霞光、兔穴、龙门", "戊辰龙门、土坡",
  "己巳蝼蚁、鳝穴、大林", "庚午大道、马厩、药箭、围场", "辛未园林、羊宫、仓雕、围场", "壬申刀剑、泉水、猿庙", "癸酉刀剑、鸦巢、淹目、泉水",
  "甲戌山林、天冈索、狼穴、陷阱", "乙亥溪水、笠郊、四野", "丙子涧水、明堂、鼠穴", "丁丑焚田、涧水、雷门", "戊寅浅山、黄鼠穴、狸穴",
  "己卯土林、土城、貉穴", "庚辰天庭、山冈、龙宫", "辛巳巴蟒、坑陷、朱扉", "壬午鹿穴、霞光、云萍", "癸未月窟、枯井、败林",
  "甲申山林、弓箭、干戈、猴洞", "乙酉野草、凤阁、蟾宫", "丙戌火坡、坑陷、罗网", "丁亥禹门、猪穴", "戊子旱江、芦野、雷庭、蝠穴",
  "己丑土田、墓所、田所、龟穴、牛栏", "庚寅败林、药枪", "辛卯弓箭、杖竿", "壬辰月殿、瀑水、龙宫", "癸巳蚓处、长江、鳅鳝、泥泞",
  "甲午山林、山冈、马厩、花楼", "乙未郊园、花楼、犴穴", "丙申烧坡、猴洞、陷阱、火窑", "丁酉凤阁、蟾宫、鸡巢", "戊戌土坡、土坑、豺穴",
  "己亥凤池、熊穴", "庚子萍湖、泉水、殿阁、人迹", "辛丑牛庙、田禾、蜈蚣、农人、金龟", "壬寅豹穴、楼林、水滩", "癸卯狐穴、蟾宫、平林",
  "甲辰山林、茂林、龙宫、巽风", "乙巳草野、巽风、蛇窝", "丙午天河、马厩、丹墀", "丁未烧园、焚巢、鹰架", "戊申土坡、猱穴",
  "己酉雉巢、土坡、仓廪", "庚戌弩箭、天庭、狗窝、猎人", "辛亥琴堂、天心", "壬子江中、蟾宫、燕室", "癸丑水田、黑道、桑林、金龟",
  "甲寅山林、平林、花木、虎垣", "乙卯雷门、茂草、莽草", "丙辰火坡、火冈、旱江", "丁巳汤也、蛇穴、朱扉", "戊午云样、土冈、獐穴、道路",
  "己未园林、沙滩、鹰穴", "庚申刀砧、厨车", "辛酉刀砧、雀林、石泉、悬针", "壬戌海滩、盐车", "癸亥㺄庙、大海、海岛、黑道",
];

const QIZHENG_MOTIONS = [
  { name: "太阳", rate: 1, direction: "顺行" },
  { name: "太阴", rate: 13, direction: "顺行" },
  { name: "岁星", rate: 1 / 5, direction: "顺行" },
  { name: "荧惑", rate: 2 / 3, direction: "顺行" },
  { name: "镇星", rate: 1 / 10, direction: "顺行" },
  { name: "太白", rate: 1, direction: "顺行" },
  { name: "辰星", rate: 1, direction: "顺行" },
  { name: "紫气", rate: 1 / 29, direction: "顺行" },
  { name: "月孛", rate: 1 / 9, direction: "顺行" },
  { name: "罗睺", rate: 1 / 18, direction: "逆行" },
  { name: "计都", rate: 1 / 18, direction: "逆行" },
];

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function requireText(inputs, key, label) {
  const value = inputs?.[key];
  if (value === undefined || value === null || String(value).trim() === "") {
    throw new TypeError(`${label}为必填项`);
  }
  return String(value).trim();
}

function integerInRange(value, minimum, maximum, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw new RangeError(`${label}必须是${minimum}至${maximum}的整数`);
  }
  return number;
}

function validateSex(value) {
  const sex = String(value ?? "").trim();
  if (!sex) throw new TypeError("性别为必填项");
  if (!["男", "女"].includes(sex)) throw new RangeError("性别必须是男或女");
  return sex;
}

function parseLeapFlag(value) {
  return ["闰月", "是闰月", "是", "true", "1"].includes(String(value ?? "").trim());
}

function resolveCalendarDate(inputs) {
  const calendar = String(inputs?.calendar ?? "").trim() || "公历";
  if (calendar === "公历") {
    const gregorian = parseGregorianDate(requireText(inputs, "birth-date", "出生日期"), { label: "出生日期" });
    return { calendar, gregorian, lunar: gregorianToLunar(gregorian) };
  }
  if (calendar !== "农历") throw new RangeError("历法必须是公历或农历");
  const year = integerInRange(requireText(inputs, "lunar-year", "农历年"), 1901, 2099, "农历年");
  const month = integerInRange(requireText(inputs, "lunar-month", "农历月"), 1, 12, "农历月");
  const day = integerInRange(requireText(inputs, "lunar-day", "农历日"), 1, 30, "农历日");
  const leap = parseLeapFlag(requireText(inputs, "leap-month", "闰月标记"));
  const gregorian = lunarToGregorian(year, month, day, leap);
  return { calendar, gregorian, lunar: { year, month, day, leap } };
}

function parseTimezone(value) {
  if (value === undefined || value === null || String(value).trim() === "") return 8;
  const match = /^UTC\s*([+-])\s*(\d{1,2})(?::(\d{2}))?$/iu.exec(String(value).trim());
  if (!match) throw new RangeError("时区必须写成UTC+8或UTC+08:00");
  const hours = Number(match[2]);
  const minutes = Number(match[3] ?? 0);
  const offset = (hours + minutes / 60) * (match[1] === "-" ? -1 : 1);
  if (offset < -12 || offset > 14 || minutes > 59) throw new RangeError("时区超出UTC-12至UTC+14");
  return offset;
}

function parseCoordinates(place) {
  const text = String(place ?? "").trim();
  let match = /^\s*([+-]?\d+(?:\.\d+)?)\s*[,，]\s*([+-]?\d+(?:\.\d+)?)\s*$/u.exec(text);
  if (!match) match = /经度\s*([+-]?\d+(?:\.\d+)?).*纬度\s*([+-]?\d+(?:\.\d+)?)/u.exec(text);
  if (!match) match = /东经\s*(\d+(?:\.\d+)?).*?(?:北纬\s*(\d+(?:\.\d+)?)|南纬\s*(\d+(?:\.\d+)?))/u.exec(text);
  if (!match) return null;
  const longitude = Number(match[1]);
  let latitude = Number(match[2] ?? match[3]);
  if (/南纬/u.test(text)) latitude *= -1;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    throw new RangeError("地点经纬度超出有效范围");
  }
  return { longitude, latitude };
}

function formatCoordinates(coordinates) {
  if (!coordinates) return "未从地点文字取得经纬度，仅保留原地点名称";
  const longitude = `${coordinates.longitude >= 0 ? "东经" : "西经"}${Math.abs(coordinates.longitude).toFixed(3)}°`;
  const latitude = `${coordinates.latitude >= 0 ? "北纬" : "南纬"}${Math.abs(coordinates.latitude).toFixed(3)}°`;
  return `${longitude}，${latitude}`;
}

function civilTimestamp(parts, timezoneOffset) {
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - timezoneOffset * 3600000;
}

function formatTimestampAtOffset(timestamp, timezoneOffset) {
  const date = new Date(timestamp + timezoneOffset * 3600000);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")} ${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
}

function adjustedCivilParts(date, time, minuteDelta) {
  const timestamp = Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute) + minuteDelta * 60000;
  const adjusted = new Date(timestamp);
  return {
    year: adjusted.getUTCFullYear(),
    month: adjusted.getUTCMonth() + 1,
    day: adjusted.getUTCDate(),
    hour: adjusted.getUTCHours(),
    minute: adjusted.getUTCMinutes(),
  };
}

function jdn(date) {
  const a = Math.floor((14 - date.month) / 12);
  const year = date.year + 4800 - a;
  const month = date.month + 12 * a - 3;
  return date.day + Math.floor((153 * month + 2) / 5) + 365 * year + Math.floor(year / 4)
    - Math.floor(year / 100) + Math.floor(year / 400) - 32045;
}

function dayPillar(date) {
  const index = mod(jdn(date) + 49, 60);
  return { index, stemIndex: index % 10, branchIndex: index % 12, name: JIAZI[index] };
}

function monthBoundary(timestamp, year) {
  const candidates = [
    { timestamp: solarTermTimestamp(year - 1, 22), branch: 0, name: "大雪" },
    ...JIE_BOUNDARIES.map((entry) => ({ ...entry, timestamp: solarTermTimestamp(year, entry.term) })),
  ].filter((entry) => entry.timestamp <= timestamp);
  return candidates.reduce((latest, entry) => (entry.timestamp > latest.timestamp ? entry : latest));
}

function neighboringJie(timestamp, year, forward) {
  const candidates = [];
  for (let candidateYear = year - 1; candidateYear <= year + 1; candidateYear += 1) {
    for (const entry of JIE_BOUNDARIES) {
      candidates.push({ ...entry, year: candidateYear, timestamp: solarTermTimestamp(candidateYear, entry.term) });
    }
  }
  const eligible = candidates.filter((entry) => forward ? entry.timestamp > timestamp : entry.timestamp < timestamp);
  if (!eligible.length) throw new Error("无法找到相邻节气");
  return eligible.reduce((selected, entry) => {
    if (!selected) return entry;
    return forward
      ? entry.timestamp < selected.timestamp ? entry : selected
      : entry.timestamp > selected.timestamp ? entry : selected;
  }, null);
}

function startAgeFromInterval(intervalMilliseconds) {
  const elapsedDays = intervalMilliseconds / 86400000;
  let nominalDays = Math.round(elapsedDays * 120);
  const years = Math.floor(nominalDays / 360);
  nominalDays -= years * 360;
  const months = Math.floor(nominalDays / 30);
  const days = nominalDays - months * 30;
  return { years, months, days, elapsedDays, text: `约${years}岁${months}个月${days}天` };
}

function fourPillars(date, time, timezoneOffset) {
  const parts = { ...date, ...time };
  const timestamp = civilTimestamp(parts, timezoneOffset);
  const solarYear = timestamp < solarTermTimestamp(date.year, 2) ? date.year - 1 : date.year;
  const yearIndex = mod(solarYear - 4, 60);
  const yearPillar = { index: yearIndex, stemIndex: yearIndex % 10, branchIndex: yearIndex % 12, name: JIAZI[yearIndex] };
  const boundary = monthBoundary(timestamp, date.year);
  const monthStartStem = [2, 4, 6, 8, 0][yearPillar.stemIndex % 5];
  const monthOffset = mod(boundary.branch - 2, 12);
  const monthStemIndex = mod(monthStartStem + monthOffset, 10);
  const monthPillar = {
    stemIndex: monthStemIndex,
    branchIndex: boundary.branch,
    name: `${STEMS[monthStemIndex]}${BRANCHES[boundary.branch]}`,
    boundary: boundary.name,
  };
  const day = dayPillar(date);
  const branchIndex = hourBranchIndex(time.hour);
  const hourStemIndex = mod((day.stemIndex % 5) * 2 + branchIndex, 10);
  const hourPillar = { stemIndex: hourStemIndex, branchIndex, name: `${STEMS[hourStemIndex]}${BRANCHES[branchIndex]}` };
  return { year: yearPillar, month: monthPillar, day, hour: hourPillar };
}

function tenGod(dayStemIndex, otherStemIndex) {
  const dayElement = STEM_ELEMENTS[dayStemIndex];
  const otherElement = STEM_ELEMENTS[otherStemIndex];
  const samePolarity = dayStemIndex % 2 === otherStemIndex % 2;
  if (dayStemIndex === otherStemIndex) return "比肩";
  if (dayElement === otherElement) return "劫财";
  if (GENERATES[dayElement] === otherElement) return samePolarity ? "食神" : "伤官";
  if (CONTROLS[dayElement] === otherElement) return samePolarity ? "偏财" : "正财";
  if (CONTROLS[otherElement] === dayElement) return samePolarity ? "七杀" : "正官";
  return samePolarity ? "偏印" : "正印";
}

function seasonalState(dayElement, monthBranch) {
  const table = [
    { branches: [2, 3], states: { 木: "旺", 火: "相", 水: "休", 金: "囚", 土: "死" } },
    { branches: [5, 6], states: { 火: "旺", 土: "相", 木: "休", 水: "囚", 金: "死" } },
    { branches: [8, 9], states: { 金: "旺", 水: "相", 土: "休", 火: "囚", 木: "死" } },
    { branches: [11, 0], states: { 水: "旺", 木: "相", 金: "休", 土: "囚", 火: "死" } },
    { branches: [1, 4, 7, 10], states: { 土: "旺", 金: "相", 火: "休", 木: "囚", 水: "死" } },
  ];
  return table.find((entry) => entry.branches.includes(monthBranch)).states[dayElement];
}

const SEASONAL_STATE_MEANINGS = Object.freeze({
  旺: "“旺”表示日主五行正当本季，是五档中最强的一档",
  相: "“相”表示日主五行受当令之气带动，是仅次于旺的一档",
  休: "“休”表示日主五行退居休位，是中间偏退的一档",
  囚: "“囚”表示日主在这个季节不当令，处在受制偏弱的一档",
  死: "“死”表示日主五行被当令之气克制，是五档中最弱的一档",
});

function normalizeBirth(inputs, needsCalendar, needsPlace, needsSex = true) {
  const calendar = needsCalendar ? resolveCalendarDate(inputs) : {
    gregorian: parseGregorianDate(requireText(inputs, "birth-date", "出生日期"), { label: "出生日期" }),
  };
  const time = parseTime(requireText(inputs, "birth-time", "出生时间"), "出生时间");
  const sex = needsSex ? validateSex(inputs?.sex) : String(inputs?.sex ?? "").trim();
  const place = needsPlace ? requireText(inputs, "birth-place", "出生地点") : String(inputs?.["birth-place"] ?? "").trim();
  return { ...calendar, time, sex, place };
}

function zipingRun(inputs, context = { random: Math.random, now: () => new Date() }) {
  void context;
  const birth = normalizeBirth(inputs, true, true);
  const timezoneText = requireText(inputs, "timezone", "时区");
  const timezoneOffset = parseTimezone(timezoneText);
  const solarTimeMode = requireText(inputs, "solar-time", "时间口径");
  if (!["使用标准时", "校正地方平太阳时（仅经度校正）"].includes(solarTimeMode)) {
    throw new RangeError("时间口径必须是使用标准时或校正地方平太阳时（仅经度校正）");
  }
  const coordinates = parseCoordinates(birth.place);
  const useLocalMeanSolarTime = solarTimeMode === "校正地方平太阳时（仅经度校正）";
  const zoneMeridian = timezoneOffset * 15;
  const minuteDelta = useLocalMeanSolarTime && coordinates ? (coordinates.longitude - zoneMeridian) * 4 : 0;
  const adjusted = adjustedCivilParts(birth.gregorian, birth.time, minuteDelta);
  const pillars = fourPillars(adjusted, adjusted, timezoneOffset);
  const pillarList = [pillars.year, pillars.month, pillars.day, pillars.hour];
  const dayStem = pillars.day.stemIndex;
  const dayElement = STEM_ELEMENTS[dayStem];
  const hidden = pillarList.map((pillar) => `${BRANCHES[pillar.branchIndex]}：${HIDDEN_STEMS[BRANCHES[pillar.branchIndex]].join("、")}`).join("；");
  const visibleGods = [
    `年干${STEMS[pillars.year.stemIndex]}：${tenGod(dayStem, pillars.year.stemIndex)}`,
    `月干${STEMS[pillars.month.stemIndex]}：${tenGod(dayStem, pillars.month.stemIndex)}`,
    `日干${STEMS[dayStem]}：日主`,
    `时干${STEMS[pillars.hour.stemIndex]}：${tenGod(dayStem, pillars.hour.stemIndex)}`,
  ].join("、");
  const hiddenGods = pillarList.map((pillar) => HIDDEN_STEMS[BRANCHES[pillar.branchIndex]]
    .map((stem) => `${stem}${tenGod(dayStem, STEMS.indexOf(stem))}`).join("、")).join("；");
  const state = seasonalState(dayElement, pillars.month.branchIndex);
  const stateMeaning = SEASONAL_STATE_MEANINGS[state];
  const four = pillarList.map((pillar) => pillar.name).join("｜");
  const yangYear = pillars.year.stemIndex % 2 === 0;
  const forward = (yangYear && birth.sex === "男") || (!yangYear && birth.sex === "女");
  const monthJiaziIndex = JIAZI.indexOf(pillars.month.name);
  if (monthJiaziIndex < 0) throw new Error("月柱不在六十甲子中");
  const fortunePillars = Array.from({ length: 8 }, (_, index) => JIAZI[mod(monthJiaziIndex + (forward ? 1 : -1) * (index + 1), 60)]);
  const directionText = `${yangYear ? "阳年" : "阴年"}${birth.sex}命${forward ? "顺行" : "逆行"}`;
  const birthTimestamp = civilTimestamp(adjusted, timezoneOffset);
  const fortuneBoundary = neighboringJie(birthTimestamp, adjusted.year, forward);
  const fortuneInterval = Math.abs(fortuneBoundary.timestamp - birthTimestamp);
  const startAge = startAgeFromInterval(fortuneInterval);
  const fortuneScope = `${forward ? "生日后未来" : "生日前过去"}节气${fortuneBoundary.name}，实历${startAge.elapsedDays.toFixed(3)}日，按三日折一年；节气时刻由程序节气公式求取`;
  const timeRule = useLocalMeanSolarTime
    ? coordinates
      ? `按经度换算地方平太阳时（仅经度校正），较标准时调整${minuteDelta.toFixed(1)}分钟`
      : "选择了地方平太阳时（仅经度校正），但出生地点未含经度，本次仍按标准时排盘"
    : "按输入的标准时排盘";
  const dayBoundaryRule = "日柱按本次排盘所用日期在午夜00:00换日，不采用23:00子初换日";
  const calendarLabel = `公历${birth.gregorian.year}年${birth.gregorian.month}月${birth.gregorian.day}日｜农历${birth.lunar.year}年${birth.lunar.leap ? "闰" : ""}${birth.lunar.month}月${birth.lunar.day}日`;
  const chartTimeBasis = useLocalMeanSolarTime && coordinates ? "地方平太阳时" : `${timezoneText}标准时`;
  const chartTimeLabel = `公历${adjusted.year}年${adjusted.month}月${adjusted.day}日${String(adjusted.hour).padStart(2, "0")}:${String(adjusted.minute).padStart(2, "0")}（${chartTimeBasis}，${BRANCHES[pillars.hour.branchIndex]}时）`;

  return {
    stages: [
      { title: "公历换定农历", detail: `${calendarLabel}，${timeRule}；实际按${chartTimeLabel}排盘。` },
      { title: "按节令排年月", detail: `以立春定年界，以${pillars.month.boundary}定月界，排得年柱${pillars.year.name}、月柱${pillars.month.name}。` },
      { title: "按日时排两柱", detail: `${dayBoundaryRule}；按公历日序得日柱${pillars.day.name}，再从日干起时得${pillars.hour.name}。` },
      { title: "查藏干与十神", detail: `逐支列藏干，并以日干${STEMS[dayStem]}为主核对十神。` },
      { title: "取月令旺衰", detail: `${STEMS[dayStem]}${dayElement}生于${BRANCHES[pillars.month.branchIndex]}月，月令状态为${state}。` },
      { title: "排大运顺逆", detail: `${directionText}，从月柱${pillars.month.name}${forward ? "顺" : "逆"}排八步：${fortunePillars.join("、")}。` },
      { title: "折算起运岁月", detail: `${fortuneScope}，得${startAge.text}起运。` },
    ],
    result: {
      title: "子平四柱",
      subtitle: `${four}｜日主${STEMS[dayStem]}${dayElement}${state}`,
      items: [
        { label: "四柱", value: four },
        { label: "藏干", value: hidden },
        { label: "十神", value: `${visibleGods}；藏干：${hiddenGods}` },
        { label: "旺衰", value: `${STEMS[dayStem]}${dayElement}生于${BRANCHES[pillars.month.branchIndex]}月：${state}` },
        { label: "大运顺逆", value: directionText },
        { label: "大运干支", value: fortunePillars.join("、") },
        { label: "起运岁月", value: startAge.text },
        { label: "公历与农历", value: calendarLabel },
        { label: "排盘时刻", value: chartTimeLabel },
        { label: "大运口径", value: fortuneScope },
        { label: "时间口径", value: timeRule },
        { label: "换日口径", value: dayBoundaryRule },
      ],
    },
    passages: [
      {
        title: "四柱以年为本、以日为主",
        original: "凡論人命，年月日時排成四柱，遁月從年，則以年為本，遁時從日，則以日為主。",
        explanation: "四柱依出生年、月、日、时排列，月干从年干推，时干从日干推。",
        source: "《三命通会》卷二“论年月日时”",
      },
      {
        title: "月令察旺衰",
        original: "盛德乘時曰旺。如春木旺，旺則生火，火乃木之子，子乘父業，故火相；木用水生，生我者父母，今子嗣得時，而生我者當知退矣，故水休。",
        explanation: `旺、相、休、囚、死依四时五行递次排定，本次为${state}：${stateMeaning}。`,
        source: "《三命通会》卷二“论五行旺相休囚死”",
      },
      {
        title: "以日主分十神",
        original: "今指甲乙為例，以日干論，甲乙在五行屬木，甲陽而乙陰也；生我者壬癸水，我生者丙丁火，尅我者庚辛金，我尅者戊己土。",
        explanation: "十神以日干为中心，先分生我、我生、克我、我克，再按阴阳同异细分。",
        source: "《三命通会》卷五“论古人立印食官财名义”",
      },
      {
        title: "大运顺逆",
        original: "以支為命而詳之，則有逆順，如陽男陰女從生月順行，陰男陽女從生月逆行。",
        explanation: "阳年男命与阴年女命从月柱顺排，阴年男命与阳年女命从月柱逆排。",
        source: "《三命通会》卷十一“消息赋注”",
      },
      {
        title: "交节折除",
        original: "古人以大運則一辰十歲，折除以三日為年；陽男陰女大運以生日後未來節氣日時為數，順而行之，陰男陽女大運以生日前過去節氣日時為數，逆而行之。",
        explanation: "顺行从生日数到未来节气，逆行从生日倒数到过去节气，再按三日折一年换算起运岁月。",
        source: "《三命通会》卷二“论大运”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "排盘", text: `本次四柱是${four}，日干${STEMS[dayStem]}为日主；月干与时干分别由年干、日干依次推得。` },
        { title: "解析", text: `${BRANCHES[pillars.month.branchIndex]}月按月令五行归类，${dayElement}在这一月为${state}；藏干和十神已逐柱列出，便于继续按原书格局细读。` },
        { title: "大运", text: `${directionText}，所以从月柱${pillars.month.name}${forward ? "顺" : "逆"}排为${fortunePillars.join("、")}；从出生时刻到${forward ? "未来" : "过去"}${fortuneBoundary.name}的实历时差按三日折一年，约${startAge.years}岁${startAge.months}个月${startAge.days}天起运。` },
      ],
      direct: `这次排出的日主是${STEMS[dayStem]}${dayElement}，生于${BRANCHES[pillars.month.branchIndex]}月，按月令为${state}；${stateMeaning}；四柱为${pillarList.map((pillar) => pillar.name).join("、")}；大运按${directionText}列出八步，约${startAge.years}岁${startAge.months}个月${startAge.days}天起运。`,
    },
  };
}

function ziweiLifeStem(yearStemIndex, lifeBranchIndex) {
  const start = [2, 4, 6, 8, 0][yearStemIndex % 5];
  return mod(start + mod(lifeBranchIndex - 2, 12), 10);
}

function ziweiBranch(day, bureauNumber) {
  let supplement = 0;
  while ((day + supplement) % bureauNumber !== 0) supplement += 1;
  const quotient = (day + supplement) / bureauNumber;
  const base = mod(2 + quotient - 1, 12);
  return mod(base + (supplement % 2 === 0 ? supplement : -supplement), 12);
}

function ziweiRun(inputs, context = { random: Math.random, now: () => new Date() }) {
  void context;
  const birth = normalizeBirth(inputs, true, false, false);
  const lunar = birth.lunar;
  const hourIndex = hourBranchIndex(birth.time.hour);
  const palaceMonth = lunar.month + (lunar.leap ? 1 : 0);
  const birthMonthName = LUNAR_MONTH_DISPLAY[lunar.month];
  const palaceMonthName = palaceMonth === 13 ? "次年正" : LUNAR_MONTH_DISPLAY[palaceMonth];
  const palaceMonthText = lunar.leap ? `闰${birthMonthName}月作${palaceMonthName}月` : `${birthMonthName}月`;
  const lifeBranch = mod(2 + palaceMonth - 1 - hourIndex, 12);
  const bodyBranch = mod(2 + palaceMonth - 1 + hourIndex, 12);
  const palaceNames = ["命宫", "兄弟", "妻妾", "子女", "财帛", "疾厄", "迁移", "奴仆", "官禄", "田宅", "福德", "父母"];
  const palaces = palaceNames.map((name, offset) => ({ name, branch: mod(lifeBranch - offset, 12) }));
  const yearIndex = mod(lunar.year - 4, 60);
  const yearStemIndex = yearIndex % 10;
  const lifeStem = ziweiLifeStem(yearStemIndex, lifeBranch);
  const lifeJiazi = `${STEMS[lifeStem]}${BRANCHES[lifeBranch]}`;
  const lifeJiaziIndex = JIAZI.indexOf(lifeJiazi);
  if (lifeJiaziIndex < 0) throw new Error("命宫干支不在六十甲子中");
  const bureauElement = NAYIN_ELEMENTS[Math.floor(lifeJiaziIndex / 2)];
  const bureauNumber = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 }[bureauElement];
  const purple = ziweiBranch(lunar.day, bureauNumber);
  const treasury = mod(4 - purple, 12);
  const purpleGroup = [
    ["紫微", 0], ["天机", -1], ["太阳", -3], ["武曲", -4], ["天同", -5], ["廉贞", -8],
  ];
  const treasuryGroup = [
    ["天府", 0], ["太阴", 1], ["贪狼", 2], ["巨门", 3], ["天相", 4], ["天梁", 5], ["七杀", 6], ["破军", 10],
  ];
  const starText = (group, origin) => group.map(([name, offset]) => `${name}${BRANCHES[mod(origin + offset, 12)]}`).join("、");
  const palaceText = palaces.map((palace) => `${palace.name}${BRANCHES[palace.branch]}`).join("、");
  const bureau = `${bureauElement}${["", "", "二", "三", "四", "五", "六"][bureauNumber]}局`;
  const lunarLabel = `${lunar.year}年${lunar.leap ? "闰" : ""}${lunar.month}月${lunar.day}日${BRANCHES[hourIndex]}时`;
  const gregorianLabel = `公历${birth.gregorian.year}年${birth.gregorian.month}月${birth.gregorian.day}日${String(birth.time.hour).padStart(2, "0")}:${String(birth.time.minute).padStart(2, "0")}`;

  return {
    stages: [
      { title: "公历换定农历", detail: `${gregorianLabel}换得农历${lunarLabel}；紫微斗数安宫以农历月、日和时支为数。` },
      { title: "安命宫与身宫", detail: `安宫月份按${palaceMonthText}；从寅起正月顺数到${palaceMonthName}月，再从该宫逆数至${BRANCHES[hourIndex]}时安命、顺数至${BRANCHES[hourIndex]}时安身，得命宫${BRANCHES[lifeBranch]}、身宫${BRANCHES[bodyBranch]}。` },
      { title: "逆布十二宫", detail: `以命宫为首逆行布列十二宫，得${palaceText}。` },
      { title: "定五行局", detail: `${JIAZI[yearIndex]}年五虎遁至命宫得${lifeJiazi}，纳音属${bureauElement}，定为${bureau}。` },
      { title: "安紫微与主星", detail: `${bureau}以农历${lunar.day}日求得紫微在${BRANCHES[purple]}，再按原书逆布紫微组、顺布天府组。` },
    ],
    result: {
      title: "紫微斗数命盘核心",
      subtitle: `命宫${BRANCHES[lifeBranch]}｜身宫${BRANCHES[bodyBranch]}｜${bureau}｜紫微${BRANCHES[purple]}`,
      items: [
        { label: "安宫月份", value: palaceMonthText },
        { label: "命宫", value: BRANCHES[lifeBranch] },
        { label: "身宫", value: BRANCHES[bodyBranch] },
        { label: "十二宫", value: palaceText },
        { label: "五行局", value: bureau },
        { label: "紫微", value: `${BRANCHES[purple]}宫` },
        { label: "主星安置", value: `${starText(purpleGroup, purple)}；${starText(treasuryGroup, treasury)}` },
        { label: "公历与农历", value: `${gregorianLabel}｜农历${lunarLabel}` },
      ],
    },
    passages: [
      {
        title: "安身命例",
        original: "大抵人命俱從寅上起正月，順數至本生月止，又自人生月起子時逆至本生時安命，順至本生時安身。又若閏月正月生者要在二月內起安身命，凡有閏月具要依此為例。",
        explanation: "命宫从安宫月逆数时辰、身宫从安宫月顺数时辰，闰月依原例一律作下一月。",
        source: "《紫微斗数全书》卷二“安身命例”",
      },
      {
        title: "安十四主星",
        original: "紫微天機逆行旁，隔一陽武天同當，又隔二位廉貞地；天府太陰與貪狼，巨門天相及天梁，七殺空三破軍位。",
        explanation: "紫微组六星按规定宫距逆布，天府组八星按规定宫距顺布。",
        source: "《紫微斗数全书》卷二“安紫微诸星诀”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "命身与十二宫", text: `本次安宫月份按${palaceMonthText}，命宫落${BRANCHES[lifeBranch]}、身宫落${BRANCHES[bodyBranch]}，十二宫已从命宫逆行排定。` },
        { title: "五行局与主星", text: `命宫干支${lifeJiazi}纳音属${bureauElement}，所以是${bureau}；紫微落${BRANCHES[purple]}宫，十四主星按两组口诀排入十二宫。` },
      ],
      direct: `这张盘的核心是命宫在${BRANCHES[lifeBranch]}、身宫在${BRANCHES[bodyBranch]}，属${bureau}，紫微在${BRANCHES[purple]}宫；这里先给出古书可直接复核的安宫与主星位置。`,
    },
  };
}

function qizhengRun(inputs, context = { random: Math.random, now: () => new Date() }) {
  void context;
  const birth = normalizeBirth(inputs, false, true, false);
  const coordinates = parseCoordinates(birth.place);
  const standardTimestamp = Date.UTC(
    birth.gregorian.year,
    birth.gregorian.month - 1,
    birth.gregorian.day,
    birth.time.hour - 8,
    birth.time.minute,
  );
  const currentWinterSolstice = solarTermTimestamp(birth.gregorian.year, 23);
  const anchorYear = standardTimestamp >= currentWinterSolstice ? birth.gregorian.year : birth.gregorian.year - 1;
  const anchorTimestamp = solarTermTimestamp(anchorYear, 23);
  const elapsedDays = (standardTimestamp - anchorTimestamp) / 86400000;
  const positions = QIZHENG_MOTIONS.map((star) => ({
    ...star,
    increment: elapsedDays * star.rate,
  }));
  const positionItems = positions.map((star) => ({
    label: star.name,
    value: `${star.increment.toFixed(3)}°增量（${star.direction}）`,
    detail: `按《张果星宗》所列平均速度，自${anchorYear}年冬至累计${elapsedDays.toFixed(3)}日。`,
  }));
  const coordinateText = formatCoordinates(coordinates);
  const incrementSummary = positions
    .map((star) => `${star.name}${star.increment.toFixed(3)}°${star.direction}`)
    .join("、");
  const standard = coordinates
    ? "时间按东八区录入，经纬度只作地点记录，本层没有伪算地平宫度"
    : "时间按东八区录入，地点文字未提供可解析经纬度";
  const anchorText = `${anchorYear}年冬至交节时刻（${formatTimestampAtOffset(anchorTimestamp, 8)}，UTC+8，程序节气公式）为起算点，各曜增量记为0°；这不代表各曜当时实际宫度为0°`;
  const scope = "只计算古书平均行度增量，不是星体位置，不是实测星历，也不包含岁差、章动、视差和不等速改正";

  return {
    stages: [
      { title: "校验出生时刻", detail: `${birth.gregorian.year}年${birth.gregorian.month}月${birth.gregorian.day}日${String(birth.time.hour).padStart(2, "0")}:${String(birth.time.minute).padStart(2, "0")}，${standard}。` },
      { title: "解析出生地点", detail: `${birth.place}：${coordinateText}。` },
      { title: "固定冬至起算点", detail: `${anchorText}。` },
      { title: "按古书平均行度累计", detail: `从最近已过冬至累计${elapsedDays.toFixed(3)}日，逐项应用日月五星、气孛罗计的顺逆平均速度，只求行度增量。` },
      { title: "标明推算边界", detail: `${scope}。` },
    ],
    result: {
      title: "七政四余冬至后平均行度增量",
      subtitle: `${birth.gregorian.year}-${String(birth.gregorian.month).padStart(2, "0")}-${String(birth.gregorian.day).padStart(2, "0")} ${String(birth.time.hour).padStart(2, "0")}:${String(birth.time.minute).padStart(2, "0")}｜${coordinates ? "已取经纬度" : "未取经纬度"}`,
      items: [
        { label: "地点坐标", value: coordinateText },
        { label: "起算点", value: anchorText },
        { label: "推算口径", value: `古书平均行度增量；${scope}` },
        ...positionItems,
      ],
    },
    passages: [
      {
        title: "七政四余平均行度",
        original: "太陽一日行一度，太陰一日行十三度，歲星五日一度，熒惑日半一度，鎮星十日一度，太白一日一度，辰星一日一度，紫氣二十九日一度，月孛九日一度，羅睺十八日一度，計都十八日一度。",
        explanation: "这段口诀给出各曜的平均行度，罗睺、计都另按原书说明作逆行累计。",
        source: "《张果星宗》卷一“星曜行度”",
      },
      {
        title: "顺逆行口径",
        original: "已上日月木火土金水、氣、孛九星，順行度，逆行宮也；惟羅、計二星，順行宮，逆行度也。",
        explanation: "日月五星与气孛按顺度累计，罗睺、计都按逆度累计。",
        source: "《张果星宗》卷一“诸星顺逆”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "本次结果", text: `本次依古书平均速度列出十一曜从${anchorYear}年冬至至出生时刻的累计行度，地点${coordinates ? "已解析经纬度，但本层只记录坐标" : "没有可解析的经纬度"}。` },
        { title: "精度边界", text: `${scope}；若要制作可校验的精密星盘，还需要明确历书、坐标系和现代天文历算来源。` },
      ],
      direct: `本次从${anchorYear}年冬至累计到出生时刻：${incrementSummary}。这些数只表示从最近已过冬至起累计走了多少度，不是星体所在宫度；${coordinates ? "地点坐标已记录" : "地点没有提供可解析经纬度"}，不能当作精密出生星盘。`,
    },
  };
}

function yanqinRun(inputs, context = { random: Math.random, now: () => new Date() }) {
  void context;
  const birth = normalizeBirth(inputs, false, false, false);
  const day = dayPillar(birth.gregorian);
  const dayBranch = BRANCHES[day.branchIndex];
  const hourBranch = BRANCHES[hourBranchIndex(birth.time.hour)];
  const dayBirds = YANQIN_BIRDS[dayBranch];
  const hourBirds = YANQIN_BIRDS[hourBranch];
  const transform = YANQIN_TRANSFORMS[day.index];
  const totalEntry = YANQIN_TOTAL_ENTRIES[day.index];
  const branchEntries = JIAZI.map((pillar, index) => ({ pillar, index }))
    .filter(({ pillar }) => pillar.endsWith(dayBranch))
    .map(({ index }) => YANQIN_TOTAL_ENTRIES[index]);
  if (!totalEntry.startsWith(day.name) || branchEntries.length !== 5) throw new Error("演禽六十甲子取化数据未与日柱对齐");
  const dayBoundaryRule = "日柱按本次排盘所用日期在午夜00:00换日，不采用23:00子初换日";

  return {
    stages: [
      { title: "定六十日柱", detail: `${dayBoundaryRule}；${birth.gregorian.year}年${birth.gregorian.month}月${birth.gregorian.day}日按日序排为${day.name}日。` },
      { title: "查日支三禽", detail: `${dayBranch}支所属三禽为${dayBirds.join("、")}。` },
      { title: "查日柱取化", detail: `在《三十六禽歌诀》的六十甲子条目中，${day.name}取化为${transform}。` },
      { title: "回查总取化道", detail: `《六十甲子总取化道》另列${totalEntry}，与本支其余四个日干条目一并展示。` },
      { title: "查时支三禽", detail: `${String(birth.time.hour).padStart(2, "0")}:${String(birth.time.minute).padStart(2, "0")}属${hourBranch}时，所属三禽为${hourBirds.join("、")}。` },
    ],
    result: {
      title: "演禽三十六禽取化",
      subtitle: `${day.name}日｜${dayBranch}支三禽${dayBirds.join("、")}｜取化${transform}`,
      items: [
        { label: "日柱", value: day.name },
        { label: "日支三禽", value: `${dayBranch}：${dayBirds.join("、")}` },
        { label: "日柱取化", value: `${day.name}：${transform}` },
        { label: "总取化道", value: totalEntry },
        { label: "时支三禽", value: `${hourBranch}：${hourBirds.join("、")}` },
        { label: "换日口径", value: dayBoundaryRule },
      ],
    },
    passages: [
      {
        title: "十二支各统三禽",
        original: "寅山虎狸豹，卯林兔狐貉，辰岡龍蛟鯨，巳湯蛇鱔蚓，午火馬鹿獐，未野羊鷹犴，申砧猴猿猱，酉刀雞烏雉，戌坡豺狼狗，亥江豬㺄熊，子湖鼠蝠燕，丑田牛獬龜。",
        explanation: "十二地支各领三禽，合成三十六禽，本次按日支和时支分别查表。",
        source: "《演禽通纂》卷上“三十六禽歌诀”",
      },
      {
        title: `${dayBranch}支五干歌诀`,
        original: YANQIN_BRANCH_VERSES[dayBranch],
        explanation: `这段列出${dayBranch}支五个日干组合的歌诀，本次${day.name}从中取${transform}。`,
        source: "《演禽通纂》卷上“三十六禽歌诀”",
      },
      {
        title: `${dayBranch}支五干总取化道`,
        original: `${branchEntries.join("；")}。`,
        explanation: `这段把${dayBranch}支五个六十甲子条目并列，本次${day.name}可直接回查为${totalEntry.replace(day.name, "")}。`,
        source: "《演禽通纂》卷上“六十甲子总取化道”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: "日柱取化", text: `${day.name}在原书歌诀中取${transform}，总取化道又列${totalEntry.replace(day.name, "")}，同时属于${dayBranch}支的${dayBirds.join("、")}三禽范围。` },
        { title: "时支参看", text: `${hourBranch}时归入${hourBirds.join("、")}三禽。` },
      ],
      direct: `这次是${day.name}日，原书取化为${transform}，${dayBranch}支三禽为${dayBirds.join("、")}；时支另属${hourBirds.join("、")}三禽。`,
    },
  };
}

function civilToAstronomical(year) {
  return year < 0 ? year + 1 : year;
}

function astronomicalToCivil(year) {
  return year <= 0 ? 1 - year : year;
}

function formatCivilYearFromAstronomical(year) {
  return year <= 0 ? `公元前${1 - year}年` : `公元${year}年`;
}

function huangjiRun(inputs, context = { random: Math.random, now: () => new Date() }) {
  void context;
  const rawYear = Number(requireText(inputs, "year", "历史年份"));
  if (!Number.isInteger(rawYear)) throw new RangeError("历史年份必须是整数");
  if (rawYear === 0) throw new RangeError("公元纪年没有0年");
  if (rawYear < -67017 || rawYear > 62583) throw new RangeError("历史年份只支持公元前67017年至公元62583年");
  const level = requireText(inputs, "level", "查看层级");
  if (!["元", "会", "运", "世"].includes(level)) throw new RangeError("查看层级必须是元、会、运或世");
  const astronomicalYear = civilToAstronomical(rawYear);
  const yuanStart = -67016;
  const offset = astronomicalYear - yuanStart;
  const yuan = Math.floor(offset / 129600) + 1;
  const withinYuan = mod(offset, 129600);
  const hui = Math.floor(withinYuan / 10800) + 1;
  const yun = Math.floor(withinYuan / 360) + 1;
  const yunWithinHui = Math.floor((withinYuan % 10800) / 360) + 1;
  const shi = Math.floor(withinYuan / 30) + 1;
  const shiWithinYun = Math.floor((withinYuan % 360) / 30) + 1;
  const yearWithinShi = withinYuan % 30 + 1;
  const shiStartAstronomical = yuanStart + (shi - 1) * 30;
  const shiEndAstronomical = shiStartAstronomical + 29;
  const displayYear = rawYear < 0 ? `公元前${Math.abs(rawYear)}年` : `${rawYear}年`;
  const shiBranch = BRANCHES[shiWithinYun - 1];
  const range = `${formatCivilYearFromAstronomical(shiStartAstronomical)}至${formatCivilYearFromAstronomical(shiEndAstronomical)}`;
  const cycleItems = {
    元: { label: "元", value: `第${yuan}元` },
    会: { label: "会", value: `${BRANCHES[hui - 1]}会（第${hui}会）` },
    运: { label: "运", value: `第${yun}运（${BRANCHES[hui - 1]}会第${yunWithinHui}运）` },
    世: { label: "世", value: `第${shi}世（${shiBranch}世，本运第${shiWithinYun}世）` },
  };
  const orderedCycleItems = [cycleItems[level], ...["元", "会", "运", "世"]
    .filter((entryLevel) => entryLevel !== level)
    .map((entryLevel) => cycleItems[entryLevel])];
  const focusText = cycleItems[level].value;

  return {
    stages: [
      { title: "统一历史纪年", detail: `${displayYear}换入无零年的公元纪年，作为本次周期定位年份。` },
      { title: "按一元十二会分层", detail: `一元十二万九千六百年，一会一万零八百年；本年落在第${yuan}元第${hui}会，即${BRANCHES[hui - 1]}会。` },
      { title: "按会内三十运定位", detail: `一运三百六十年，本年是全元第${yun}运，也是${BRANCHES[hui - 1]}会第${yunWithinHui}运。` },
      { title: "按运内十二世定位", detail: `一世三十年，本年是全元第${shi}世、本运第${shiWithinYun}世，处于本世第${yearWithinShi}年。` },
    ],
    result: {
      title: `皇极经世·${level}层历史周期`,
      subtitle: `重点：${level}｜${focusText}｜${displayYear}`,
      items: [
        ...orderedCycleItems,
        { label: "世内年序", value: `第${yearWithinShi}年` },
        { label: "本世范围", value: range },
        { label: "周期基点", value: "以公元前67017年为本元首年，并以公元前2357年唐尧甲辰为第2156世第11年反校" },
        { label: "查看层级", value: level },
      ],
    },
    passages: [
      {
        title: "元会运世层级",
        original: "日經天之元，月經天之會，星經天之運，辰經天之世。",
        explanation: "元、会、运、世依次把大周期分成较小的历史时间层级。",
        source: "《皇极经世》卷十二“观物篇”",
      },
      {
        title: "各层周期年数",
        original: "三十年為一世，則一運得三百六十年，一會得一萬八百年，一元得一十二萬九千六百年。",
        explanation: "一世三十年、十二世为一运、三十运为一会、十二会为一元。",
        source: "《皇极经世索隐》卷上“经世观物总要”",
      },
      {
        title: "唐尧甲辰反校",
        original: "甲辰，唐帝堯肇位於平陽，號陶唐氏。",
        explanation: "以书中唐尧甲辰所在世次配合公元前二三五七年，可反推出本元首年的纪年基点。",
        source: "《皇极经世》卷一上“以运经世”",
      },
    ],
    analysis: {
      paragraphs: [
        { title: `${level}层重点`, text: `本次选择${level}层，重点显示${focusText}；${displayYear}的完整位置是第${yuan}元、${BRANCHES[hui - 1]}会、第${yun}运、第${shi}世，本世从${formatCivilYearFromAstronomical(shiStartAstronomical)}起，到${formatCivilYearFromAstronomical(shiEndAstronomical)}止。` },
        { title: "用途", text: "这里按古书的历史时间尺度定位，只展示元、会、运、世及年序，不把历史周期改写成个人命运判断。" },
      ],
      direct: `${displayYear}位于第${yuan}元、${BRANCHES[hui - 1]}会、第${yun}运、第${shi}世，是本世第${yearWithinShi}年；这个入口只看历史周期，不作个人吉凶判断。`,
    },
  };
}

export const BIRTH_CYCLE_ENGINES = Object.freeze({
  ziping: Object.freeze({ run: zipingRun }),
  ziwei: Object.freeze({ run: ziweiRun }),
  qizheng: Object.freeze({ run: qizhengRun }),
  yanqin: Object.freeze({ run: yanqinRun }),
  "huangji-history": Object.freeze({ run: huangjiRun }),
});
