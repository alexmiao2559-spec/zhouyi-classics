import {
  ZHANCHA_FIRST_PASSAGES,
  ZHANCHA_FIRST_WHEELS,
  ZHANCHA_NO_POSSESSION,
  ZHANCHA_PREPARATION_PASSAGES,
  ZHANCHA_SECOND_FACES,
  ZHANCHA_SECOND_PASSAGES,
  ZHANCHA_THIRD_PASSAGES,
  ZHANCHA_THIRD_RESULTS,
  ZHANCHA_THIRD_WHEELS,
} from "../data/zhancha-data.js";

const GROUP_ONE = "第一组十轮：十善十恶";
const GROUP_TWO = "第二组三轮：身口意业的久近与强弱";
const GROUP_THREE = "第三组六轮：三世果报与所问事项";
const SMALL_CHINESE_NUMBERS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function textValue(value) {
  return value == null ? "" : String(value).trim();
}

function normalizeKarma(value) {
  return textValue(value)
    .replace(/殺/gu, "杀")
    .replace(/盜/gu, "盗")
    .replace(/婬/gu, "淫")
    .replace(/兩/gu, "两")
    .replace(/惡/gu, "恶")
    .replace(/綺/gu, "绮")
    .replace(/貪/gu, "贪")
    .replace(/瞋/gu, "瞋")
    .replace(/見/gu, "见");
}

function requirePreparation(value) {
  if (value && typeof value === "object") {
    const complete = value.homage === true
      && value.vows === true
      && value.offering === true
      && Number(value.recitations) >= 1000
      && value.prayer === true;
    if (complete) return;
  }
  const text = textValue(value);
  if (text.includes("已完成")
    && text.includes("礼敬")
    && text.includes("发愿")
    && text.includes("供养")
    && text.includes("称名千遍")
    && text.includes("祈请")) return;
  throw new Error("请先完成经文规定的礼敬、发愿、供养和称名千遍，再启动木轮。");
}

function resolveGroup(value) {
  const text = textValue(value);
  if (text === GROUP_ONE || /第一组|十善十恶/u.test(text)) return 1;
  if (text === GROUP_TWO || /第二组|久近与强弱/u.test(text)) return 2;
  if (text === GROUP_THREE || /第三组|三世果报/u.test(text)) return 3;
  throw new Error("请选择第一组、第二组或第三组木轮。");
}

function isProgramMode(value) {
  const text = textValue(value);
  if (/程序/u.test(text)) return true;
  if (/录入|錄入|实物|實物/u.test(text)) return false;
  throw new Error("请选择程序逐次投轮或录入实物轮相。");
}

function randomIndex(length, context) {
  const random = typeof context?.random === "function" ? context.random : Math.random;
  const value = Number(random());
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error("随机函数必须返回大于等于零且小于一的数。");
  return Math.floor(value * length);
}

function splitTokens(value) {
  if (Array.isArray(value)) return value;
  const text = textValue(value);
  if (!text) return [];
  return text.split(/[\s,，、;；|｜]+/u).filter(Boolean);
}

function firstStateForToken(token, wheel) {
  const raw = token && typeof token === "object" ? token.state ?? token.karma : token;
  const text = normalizeKarma(raw);
  if (!text || /^(空|空白|无|無)$/u.test(text)) return "空";
  if (text === "善" || text === normalizeKarma(wheel.good)) return "善";
  if (text === "恶" || text === normalizeKarma(wheel.evil)) return "恶";
  throw new Error(`第一组第${SMALL_CHINESE_NUMBERS[wheel.number]}轮只能记录“善”“恶”“空”或本轮对应业名。`);
}

function makeFirstCast(wheel, state) {
  return Object.freeze({
    wheel: wheel.number,
    domain: wheel.domain,
    state,
    karma: state === "善" ? wheel.good : state === "恶" ? wheel.evil : null,
  });
}

function resolveFirstCasts(inputs, context) {
  if (isProgramMode(inputs.mode)) {
    return Object.freeze(ZHANCHA_FIRST_WHEELS.map((wheel) => {
      const state = ["善", "恶", "空", "空"][randomIndex(4, context)];
      return makeFirstCast(wheel, state);
    }));
  }
  const tokens = splitTokens(inputs["wheel-record"] ?? inputs.wheelRecord);
  if (tokens.length !== 10) throw new Error("第一组必须按顺序记录十轮，每轮写“善”“恶”或“空”。");
  return Object.freeze(ZHANCHA_FIRST_WHEELS.map((wheel, index) => makeFirstCast(wheel, firstStateForToken(tokens[index], wheel))));
}

function describeFirstCast(cast) {
  const ordinal = SMALL_CHINESE_NUMBERS[cast.wheel];
  return cast.state === "空" ? `第${ordinal}轮${cast.domain}业为空` : `第${ordinal}轮${cast.domain}业为${cast.state}·${cast.karma}`;
}

function runFirst(inputs, context) {
  const casts = resolveFirstCasts(inputs, context);
  const shown = casts.filter((cast) => cast.state !== "空");
  const goodCount = casts.filter((cast) => cast.state === "善").length;
  const evilCount = casts.filter((cast) => cast.state === "恶").length;
  const blankCount = casts.length - goodCount - evilCount;

  return {
    stages: [
      { title: "确认经文前行", detail: "已确认完成礼敬、发愿、供养、称名千遍和祈请，才进入第一组投轮。" },
      { title: "逐轮投出十轮", detail: casts.map(describeFirstCast).join("；") },
      { title: "逐项核对善恶", detail: `十轮共显善${goodCount}项、恶${evilCount}项、空白${blankCount}项。` },
    ],
    result: {
      title: "第一组·十善十恶逐轮结果",
      subtitle: `善${goodCount}项｜恶${evilCount}项｜空白${blankCount}项`,
      items: [
        {
          label: "第一组十轮记录",
          value: casts.map((cast) => cast.state).join(" "),
          detail: "进入第二组时，把这十项原样填入第一组十轮记录。",
        },
        ...casts.map((cast) => ({
          label: `第${cast.wheel}轮·${cast.domain}`,
          value: cast.state === "空" ? "空白" : `${cast.state}·${cast.karma}`,
          detail: cast.state === "空" ? "本轮善恶两面均未显出。" : `本轮显出${cast.karma}。`,
        })),
      ],
    },
    passages: [...ZHANCHA_PREPARATION_PASSAGES, ...ZHANCHA_FIRST_PASSAGES],
    analysis: {
      paragraphs: [
        { title: "逐轮结果", text: shown.length ? `本次显出${shown.map((cast) => cast.karma).join("、")}，其余${blankCount}轮为空白。` : "本次十轮全部为空白。" },
        { title: "下一步", text: shown.length ? "若要辨别某一项业的久近强弱，只能选中这一项，再进入第二组投它所属的一轮。" : "第一组没有显出具体业，不能进入第二组辨别久近强弱。" },
      ],
      direct: shown.length
        ? `直白说，这一组逐项显出${shown.map((cast) => `${cast.state}·${cast.karma}`).join("、")}；它只列宿世善恶业种，不把十轮合成一个吉凶。`
        : "直白说，这次十轮都没有显出善恶字面，不能凭空补出一项业。",
    },
    record: Object.freeze({ group: 1, casts }),
  };
}

function normalizePriorCast(value, index) {
  const wheel = ZHANCHA_FIRST_WHEELS[index];
  if (value && typeof value === "object" && Number(value.wheel) === wheel.number) {
    return makeFirstCast(wheel, firstStateForToken(value, wheel));
  }
  return makeFirstCast(wheel, firstStateForToken(value, wheel));
}

function requireFirstGroup(value) {
  const raw = Array.isArray(value) ? value : value?.casts ?? splitTokens(value);
  if (!Array.isArray(raw) || raw.length !== 10) {
    throw new Error("第二组必须承接一份完整的第一组十轮记录。");
  }
  return Object.freeze(raw.map(normalizePriorCast));
}

function resolveSecondFace(inputs, context) {
  if (isProgramMode(inputs.mode)) return ZHANCHA_SECOND_FACES[randomIndex(ZHANCHA_SECOND_FACES.length, context)];
  const raw = inputs["wheel-record"] ?? inputs.wheelRecord ?? inputs.secondCast;
  if (Array.isArray(raw)) {
    if (raw.length !== 1) throw new Error("第二组每次只能投所选业对应的一轮，不能把三轮一掷通占。");
    return resolveSecondFace({ ...inputs, "wheel-record": raw[0] }, context);
  }
  const text = textValue(raw).replace(/[\s·，,、]/gu, "");
  const aliases = new Map([
    ["善久强", "善久强"], ["粗长画", "善久强"], ["粗長畫", "善久强"],
    ["善近弱", "善近弱"], ["细短画", "善近弱"], ["細短畫", "善近弱"],
    ["恶久强", "恶久强"], ["惡久強", "恶久强"], ["粗深刻", "恶久强"],
    ["恶近弱", "恶近弱"], ["惡近弱", "恶近弱"], ["细浅刻", "恶近弱"], ["細淺刻", "恶近弱"],
  ]);
  const faceName = aliases.get(text);
  if (!faceName) throw new Error("第二组一轮只能记录善久强、善近弱、恶久强或恶近弱。");
  return ZHANCHA_SECOND_FACES.find((face) => face.face === faceName);
}

function runSecond(inputs, context) {
  const firstCasts = requireFirstGroup(inputs.firstGroup ?? inputs["first-group"] ?? inputs["first-group-record"]);
  const selectedName = normalizeKarma(inputs.selectedKarma ?? inputs["selected-karma"]);
  if (!selectedName) throw new Error("请先从第一组命中的具体善恶业中选择一项。");
  const selected = firstCasts.find((cast) => cast.karma && normalizeKarma(cast.karma) === selectedName);
  if (!selected) throw new Error(`第一组结果中没有命中“${selectedName}”，第二组不能据此投轮。`);
  const face = resolveSecondFace(inputs, context);
  const corresponding = selected.state === face.polarity;
  const cast = Object.freeze({
    domain: selected.domain,
    selectedKarma: selected.karma,
    face: face.face,
    polarity: face.polarity,
    duration: face.duration,
    strength: face.strength,
    corresponding,
  });

  return {
    stages: [
      { title: "确认经文前行", detail: "已确认完成礼敬、发愿、供养、称名千遍和祈请，才进入第二组投轮。" },
      { title: "承接第一组具体业", detail: `第一组已经显出${selected.state}·${selected.karma}，归属${selected.domain}业。` },
      { title: `单投${selected.domain}轮`, detail: `只投${selected.domain}轮一次，显出${face.face}。` },
      { title: "核对是否相应", detail: corresponding ? `${face.polarity}面与第一组的${selected.state}业相应。` : `${face.polarity}面与第一组的${selected.state}业相反，经文判为不相应。` },
    ],
    result: {
      title: corresponding ? `第二组·${selected.karma}·${face.duration}而${face.strength}` : `第二组·${selected.karma}·轮相不相应`,
      subtitle: corresponding ? `${selected.domain}轮｜${face.face}` : `${selected.domain}轮｜本次结果作废`,
      items: [
        { label: "第一组所现业", value: `${selected.state}·${selected.karma}` },
        { label: "本次所投", value: `${selected.domain}轮一轮` },
        { label: "第二组字面", value: face.face, detail: `${face.mark}表示${face.polarity}业积习${face.duration}、所作${face.strength}。` },
        { label: "相应", value: corresponding ? "是" : "否" },
      ],
    },
    passages: [...ZHANCHA_PREPARATION_PASSAGES, ...ZHANCHA_SECOND_PASSAGES],
    analysis: {
      paragraphs: [
        { title: "承接关系", text: `本次只解释第一组已经显出的${selected.karma}，没有越过第一组另选别的业。` },
        { title: "久近强弱", text: corresponding ? `${face.face}直指这项${selected.state}业积习${face.duration}、力量${face.strength}。` : `善恶性质前后相反，经文把这次结果判为虚谬。` },
      ],
      direct: corresponding
        ? `直白说，第一组显出${selected.karma}，第二组只投${selected.domain}轮，结果说这项${selected.state}业积习${face.duration}、力量${face.strength}。`
        : `直白说，第一组是${selected.state}·${selected.karma}，第二组却显出${face.polarity}面，两组不相应，不能作为有效结果。`,
    },
    record: Object.freeze({ group: 2, cast }),
  };
}

function normalizeThirdValue(value) {
  if (value == null) return null;
  const text = textValue(value);
  if (!text || /^(空|空白|无|無)$/u.test(text)) return null;
  if (!/^\d+$/u.test(text)) return Number.NaN;
  return Number(text);
}

function parseThirdRows(value) {
  if (Array.isArray(value)) return value;
  const text = textValue(value);
  if (!text) return [];
  return text.split(/[\r\n;；]+/u).filter((row) => row.trim()).map(splitTokens);
}

function validateThirdThrows(raw) {
  if (!Array.isArray(raw) || raw.length !== 3) throw new Error("第三组六轮必须共三投，并分别保留三次记录。");
  return Object.freeze(raw.map((row, throwIndex) => {
    if (!Array.isArray(row) || row.length !== 6) throw new Error(`第三组第${throwIndex + 1}投必须每投六轮。`);
    return Object.freeze(row.map((value, wheelIndex) => {
      const normalized = normalizeThirdValue(value);
      const wheel = ZHANCHA_THIRD_WHEELS[wheelIndex];
      if (!wheel.faces.includes(normalized)) {
        const numberNames = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八"];
        const choices = wheel.faces.filter((face) => face != null).map((face) => numberNames[face]);
        throw new Error(`第三组第${SMALL_CHINESE_NUMBERS[wheel.number]}轮只能记录${choices.join("、")}或空。`);
      }
      return normalized;
    }));
  }));
}

function resolveThirdThrows(inputs, context) {
  if (!isProgramMode(inputs.mode)) return validateThirdThrows(parseThirdRows(inputs["wheel-record"] ?? inputs.wheelRecord));
  return Object.freeze(Array.from({ length: 3 }, () => Object.freeze(ZHANCHA_THIRD_WHEELS.map((wheel) => wheel.faces[randomIndex(4, context)]))));
}

function displayThrow(values) {
  return values.map((value) => value ?? "空").join("、");
}

function runThird(inputs, context) {
  const throws = resolveThirdThrows(inputs, context);
  const subtotals = throws.map((values) => values.reduce((sum, value) => sum + (value ?? 0), 0));
  const total = subtotals.reduce((sum, value) => sum + value, 0);
  const noPossession = throws.every((values) => values.every((value) => value == null));
  const entry = noPossession ? null : ZHANCHA_THIRD_RESULTS[total - 1];
  if (!noPossession && !entry) throw new Error(`第三组三投合数${total}不在一至一百八十九相内。`);
  const question = textValue(inputs.question);

  return {
    stages: [
      { title: "确认经文前行", detail: "已确认完成礼敬、发愿、供养、称名千遍和祈请，才进入第三组投轮。" },
      { title: "组六轮", detail: "六轮依次使用一至三、四至六、七至九、十至十二、十三至十五、十六至十八，各轮第四面为空。" },
      { title: "六轮同投三次", detail: `第一投：${displayThrow(throws[0])}；第二投：${displayThrow(throws[1])}；第三投：${displayThrow(throws[2])}。` },
      { title: "累计合数", detail: noPossession ? "三投十八面全空，不以数字零查相。" : `三次小计为${subtotals.join("、")}，合数${total}，对应第${total}相。` },
    ],
    result: {
      title: noPossession ? "第三组·三投皆空·无所有" : `第三组·第${total}相`,
      subtitle: noPossession ? "经文另立无所有，不设第零相" : `三投合数${total}｜${entry.original.replace(/^.+者、|[；。]$/gu, "")}`,
      items: [
        ...throws.map((values, index) => ({ label: `第${index + 1}投`, value: displayThrow(values), detail: `本投小计${subtotals[index]}。` })),
        { label: "三投合数", value: noPossession ? "全空" : total },
        ...(question ? [{ label: "所问事项", value: question }] : []),
      ],
    },
    passages: [...ZHANCHA_PREPARATION_PASSAGES, ...ZHANCHA_THIRD_PASSAGES, noPossession ? ZHANCHA_NO_POSSESSION : entry],
    analysis: {
      paragraphs: [
        { title: "三次轮相", text: `三次六轮依次为${throws.map((values) => `〔${displayThrow(values)}〕`).join("、")}。` },
        { title: "对应经文", text: noPossession ? "十八面全空时，经文直接称为无所有，不进入一百八十九相。" : `合数${total}只对应第${total}相“${entry.original.replace(/^.+者、|[；。]$/gu, "")}”。` },
      ],
      direct: noPossession
        ? "直白说，三投十八面全空，经文把这一种情况单独称为无所有，不是第零相。"
        : `直白说，三投合数是${total}，对应第${total}相；${entry.meaning}。`,
    },
    record: Object.freeze({ group: 3, throws, total, noPossession }),
  };
}

function run(inputs = {}, context = {}) {
  requirePreparation(inputs.preparation);
  const group = resolveGroup(inputs["wheel-group"] ?? inputs.wheelGroup ?? inputs.group);
  if (group === 1) return runFirst(inputs, context);
  if (group === 2) return runSecond(inputs, context);
  return runThird(inputs, context);
}

export const ZHANCHA_ENGINE = Object.freeze({ run });
