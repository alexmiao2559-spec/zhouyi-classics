export const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

export const TRIGRAMS = [
  { number: 1, name: "乾", element: "金", bits: "111" },
  { number: 2, name: "兌", element: "金", bits: "110" },
  { number: 3, name: "離", element: "火", bits: "101" },
  { number: 4, name: "震", element: "木", bits: "100" },
  { number: 5, name: "巽", element: "木", bits: "011" },
  { number: 6, name: "坎", element: "水", bits: "010" },
  { number: 7, name: "艮", element: "土", bits: "001" },
  { number: 8, name: "坤", element: "土", bits: "000" },
];

const GENERATES = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const CONTROLS = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

const CATEGORY_RELATION_TEXT = {
  general: {
    "body-controls-other": "事情受你掌握，所问可为。",
    "other-controls-body": "事情反过来压住自己，所问不利。",
    "body-generates-other": "自己不断向外付出，容易有耗失。",
    "other-generates-body": "事情对自己有助益，容易得到推进。",
    same: "双方气势相合，事情较顺。",
  },
  marriage: {
    "body-controls-other": "婚事可成，但成得较迟。",
    "other-controls-body": "婚事难成，勉强促成也容易有害。",
    "body-generates-other": "婚事难成，或会因婚事有所损失。",
    "other-generates-body": "婚事较易成，也可能因婚事有所得。",
    same: "双方相合，婚事吉利。",
  },
  plan: {
    "body-controls-other": "所谋可成，但成得较迟。",
    "other-controls-body": "所谋难成，继续强求还可能有害。",
    "body-generates-other": "谋划很多，真正落实的较少。",
    "other-generates-body": "助力会来，事情较容易自然促成。",
    same: "所谋与自身相合，结果较称意。",
  },
  career: {
    "body-controls-other": "名位可成，但需要等待。",
    "other-controls-body": "名位难成。",
    "body-generates-other": "追求名位不易成功，也要防因名受损。",
    "other-generates-body": "名位较易成，也可能因名有所得。",
    same: "名位与自身相合，较为称意。",
  },
  wealth: {
    "body-controls-other": "有财可得。",
    "other-controls-body": "难以得财。",
    "body-generates-other": "财上容易有损耗。",
    "other-generates-body": "财上容易有进益。",
    same: "财利较顺。",
  },
  trade: {
    "body-controls-other": "交易有财。",
    "other-controls-body": "交易难成。",
    "body-generates-other": "交易难成，或会因交易有损失。",
    "other-generates-body": "交易容易成交，成交后有财。",
    same: "双方条件相合，交易容易成交。",
  },
  travel: {
    "body-controls-other": "可以出行，到达后多能得意。",
    "other-controls-body": "出行不利，途中容易遇到麻烦。",
    "body-generates-other": "出行容易有额外破耗。",
    "other-generates-body": "出行可能有意外所得。",
    same: "出行较顺快。",
  },
  traveler: {
    "body-controls-other": "行人会回来，但归来较迟。",
    "other-controls-body": "行人暂难归来。",
    "body-generates-other": "行人尚未归来。",
    "other-generates-body": "行人将较快归来。",
    same: "归期已经不远。",
  },
  lost: {
    "body-controls-other": "失物可寻，但找到得较迟。",
    "other-controls-body": "失物难寻。",
    "body-generates-other": "失物不易再见。",
    "other-generates-body": "失物较容易寻回。",
    same: "失物多半没有真正丢远。",
  },
  health: {
    "body-controls-other": "古籍把它解作病势较易安定。",
    "other-controls-body": "古籍把它解作病势对人不利。",
    "body-generates-other": "古籍把它解作病势迁延、较难好转。",
    "other-generates-body": "古籍把它解作病势较易好转。",
    same: "古籍把它解作病势较易安定。",
  },
  lawsuit: {
    "body-controls-other": "古籍把诉讼局面解作自己一方占优。",
    "other-controls-body": "古籍把诉讼局面解作对方占优。",
    "body-generates-other": "古籍认为这并非表示自己失理，但可能因官讼有所损失。",
    "other-generates-body": "古籍认为自己一方较易得理或有所得。",
    same: "古籍把它解作有扶持、也有和解之意。",
  },
  home: {
    "body-controls-other": "家宅多吉。",
    "other-controls-body": "家宅多有不利。",
    "body-generates-other": "家宅容易有耗散或失物之忧。",
    "other-generates-body": "家宅容易有进益或馈送之喜。",
    same: "家宅较安稳。",
  },
};

export function remainderNumber(value, divisor) {
  if (!Number.isInteger(value) || value < 1 || !Number.isInteger(divisor) || divisor < 1) {
    throw new RangeError("取余数时必须使用正整数");
  }
  return value % divisor || divisor;
}

function trigramByNumber(number) {
  return TRIGRAMS[number - 1];
}

function trigramByBits(bits) {
  const trigram = TRIGRAMS.find((item) => item.bits === bits);
  if (!trigram) throw new Error(`无效的三爻卦象：${bits}`);
  return trigram;
}

function branchNumber(branch, fieldName) {
  const index = EARTHLY_BRANCHES.indexOf(branch);
  if (index < 0) throw new RangeError(`${fieldName}必须是子至亥十二支之一`);
  return index + 1;
}

function integerInRange(value, minimum, maximum, fieldName) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw new RangeError(`${fieldName}必须是${minimum}至${maximum}的整数`);
  }
  return number;
}

function relationLabel(kind, targetLabel, otherLabel) {
  if (targetLabel === "體" && otherLabel === "用" && kind === "same") return "體用比和";
  return {
    "body-controls-other": `${targetLabel}克${otherLabel}`,
    "other-controls-body": `${otherLabel}克${targetLabel}`,
    "body-generates-other": `${targetLabel}生${otherLabel}`,
    "other-generates-body": `${otherLabel}生${targetLabel}`,
    same: `${targetLabel}與${otherLabel}比和`,
  }[kind];
}

function relationBetween(targetElement, otherElement, targetLabel, otherLabel) {
  if (!(targetElement in GENERATES) || !(otherElement in GENERATES)) {
    throw new RangeError("五行必须是木、火、土、金、水之一");
  }

  let kind;
  if (targetElement === otherElement) kind = "same";
  else if (CONTROLS[targetElement] === otherElement) kind = "body-controls-other";
  else if (CONTROLS[otherElement] === targetElement) kind = "other-controls-body";
  else if (GENERATES[targetElement] === otherElement) kind = "body-generates-other";
  else kind = "other-generates-body";

  const positive = ["body-controls-other", "other-generates-body", "same"].includes(kind);
  return {
    kind,
    label: relationLabel(kind, targetLabel, otherLabel),
    tone: positive ? "positive" : "negative",
    targetLabel,
    otherLabel,
  };
}

export function relationAgainstBody(bodyElement, otherElement, otherLabel = "用") {
  return relationBetween(bodyElement, otherElement, "體", otherLabel);
}

function bodySeasonState(bodyElement, lunarMonth) {
  const seasonal = {
    1: { prosperous: "木", declining: "土", label: "春" },
    2: { prosperous: "木", declining: "土", label: "春" },
    3: { prosperous: "土", declining: "水", label: "辰月" },
    4: { prosperous: "火", declining: "金", label: "夏" },
    5: { prosperous: "火", declining: "金", label: "夏" },
    6: { prosperous: "土", declining: "水", label: "未月" },
    7: { prosperous: "金", declining: "木", label: "秋" },
    8: { prosperous: "金", declining: "木", label: "秋" },
    9: { prosperous: "土", declining: "水", label: "戌月" },
    10: { prosperous: "水", declining: "火", label: "冬" },
    11: { prosperous: "水", declining: "火", label: "冬" },
    12: { prosperous: "土", declining: "水", label: "丑月" },
  }[lunarMonth];

  const state = bodyElement === seasonal.prosperous ? "旺" : bodyElement === seasonal.declining ? "衰" : "平";
  return { ...seasonal, state };
}

function flipBit(bits, index) {
  const values = [...bits];
  values[index] = values[index] === "1" ? "0" : "1";
  return values.join("");
}

export function castByLunarTime(input) {
  const yearNumber = branchNumber(input?.yearBranch, "年支");
  const hourNumber = branchNumber(input?.hourBranch, "时辰");
  const lunarMonth = integerInRange(input?.lunarMonth, 1, 12, "农历月");
  const lunarDay = integerInRange(input?.lunarDay, 1, 30, "农历日");
  const upperSum = yearNumber + lunarMonth + lunarDay;
  const total = upperSum + hourNumber;
  const upperNumber = remainderNumber(upperSum, 8);
  const lowerNumber = remainderNumber(total, 8);
  const movingLine = remainderNumber(total, 6);
  const upper = trigramByNumber(upperNumber);
  const lower = trigramByNumber(lowerNumber);
  const primaryBits = `${lower.bits}${upper.bits}`;
  const changedBits = flipBit(primaryBits, movingLine - 1);
  const changedLower = trigramByBits(changedBits.slice(0, 3));
  const changedUpper = trigramByBits(changedBits.slice(3, 6));
  const mutualSource = primaryBits === "111111" || primaryBits === "000000" ? "changed" : "primary";
  const mutualSourceBits = mutualSource === "changed" ? changedBits : primaryBits;
  const mutualLower = trigramByBits(mutualSourceBits.slice(1, 4));
  const mutualUpper = trigramByBits(mutualSourceBits.slice(2, 5));
  const mutualBits = `${mutualLower.bits}${mutualUpper.bits}`;
  const movingPosition = movingLine <= 3 ? "下卦" : "上卦";
  const bodyPosition = movingLine <= 3 ? "上卦" : "下卦";
  const body = { ...(movingLine <= 3 ? upper : lower), position: bodyPosition };
  const use = { ...(movingLine <= 3 ? lower : upper), position: movingPosition };
  const changedTrigram = movingLine <= 3 ? changedLower : changedUpper;
  const bodyMutual = {
    ...(bodyPosition === "上卦" ? mutualUpper : mutualLower),
    position: bodyPosition === "上卦" ? "上互" : "下互",
  };
  const useMutual = {
    ...(bodyPosition === "上卦" ? mutualLower : mutualUpper),
    position: bodyPosition === "上卦" ? "下互" : "上互",
  };
  const relations = {
    use: { ...relationAgainstBody(body.element, use.element, "用"), sourceKeys: ["fiveElements", "bodyUse"] },
    bodyMutualToBody: {
      ...relationBetween(body.element, bodyMutual.element, "體", "體互"),
      sourceKeys: ["fiveElements", "mutualRoles"],
    },
    useMutualToBody: {
      ...relationBetween(body.element, useMutual.element, "體", "用互"),
      sourceKeys: ["fiveElements", "mutualRoles"],
    },
    useMutualToUse: {
      ...relationBetween(use.element, useMutual.element, "用", "用互"),
      sourceKeys: ["fiveElements", "mutualRoles", "observation"],
    },
    changed: {
      ...relationAgainstBody(body.element, changedTrigram.element, "變卦"),
      sourceKeys: ["fiveElements", "sequence"],
    },
  };
  const seasons = {
    body: { ...bodySeasonState(body.element, lunarMonth), sourceKeys: ["season", "seasonRule"] },
    use: { ...bodySeasonState(use.element, lunarMonth), sourceKeys: ["season", "seasonRule"] },
    bodyMutual: { ...bodySeasonState(bodyMutual.element, lunarMonth), sourceKeys: ["season", "seasonRule"] },
    useMutual: { ...bodySeasonState(useMutual.element, lunarMonth), sourceKeys: ["season", "seasonRule"] },
    changed: { ...bodySeasonState(changedTrigram.element, lunarMonth), sourceKeys: ["season", "seasonRule"] },
  };
  const partyEntries = [
    { trigram: body, season: seasons.body },
    { trigram: use, season: seasons.use },
    { trigram: bodyMutual, season: seasons.bodyMutual },
    { trigram: useMutual, season: seasons.useMutual },
    { trigram: changedTrigram, season: seasons.changed },
  ];
  const partyFor = (element) => {
    const members = partyEntries.filter((entry) => entry.trigram.element === element);
    return {
      count: members.length,
      prosperous: members.filter((entry) => entry.season.state === "旺").length,
      declining: members.filter((entry) => entry.season.state === "衰").length,
      sourceKeys: ["partyRule", "seasonRule"],
    };
  };
  const parties = {
    body: partyFor(body.element),
    use: partyFor(use.element),
  };

  return {
    input: {
      yearBranch: input.yearBranch,
      yearNumber,
      lunarMonth,
      lunarDay,
      hourBranch: input.hourBranch,
      hourNumber,
    },
    sums: { upper: upperSum, total },
    upper,
    lower,
    movingLine,
    primaryBits,
    mutual: { lower: mutualLower, upper: mutualUpper, bits: mutualBits, source: mutualSource },
    changed: { lower: changedLower, upper: changedUpper, bits: changedBits, trigram: changedTrigram },
    body,
    use,
    bodyMutual,
    useMutual,
    relations,
    season: seasons.body,
    seasons,
    parties,
    steps: [
      {
        title: "年月日合数",
        detail: `${input.yearBranch}年取${yearNumber}，月取${lunarMonth}，日取${lunarDay}，合为${upperSum}。`,
        sourceKeys: ["cast"],
      },
      {
        title: "除八定上卦",
        detail: `${upperSum}除以八，余${upperNumber}，上卦为${upper.name}。`,
        sourceKeys: ["divideEight"],
      },
      {
        title: "加时定下卦",
        detail: `再加${input.hourBranch}时${hourNumber}，总数${total}；除以八余${lowerNumber}，下卦为${lower.name}。`,
        sourceKeys: ["cast", "divideEight"],
      },
      {
        title: "除六定动爻",
        detail: `${total}除以六，余${movingLine}，第${movingLine}爻动。`,
        sourceKeys: ["divideSix"],
      },
      {
        title: "取互卦",
        detail:
          mutualSource === "changed"
            ? `本卦为纯${upper.name}，依“乾坤无互，互其变卦”，取变卦二三四爻为下互${mutualLower.name}、三四五爻为上互${mutualUpper.name}。`
            : `去初爻和上爻，以二三四爻为下互${mutualLower.name}，三四五爻为上互${mutualUpper.name}。`,
        sourceKeys: ["mutual"],
      },
      {
        title: "动爻变卦",
        detail: `第${movingLine}爻阴阳相变，${movingPosition}${use.name}变为${changedTrigram.name}。`,
        sourceKeys: ["divideSix"],
      },
      {
        title: "分体用",
        detail: `${movingPosition}有动爻，以${bodyPosition}${body.name}为体、${movingPosition}${use.name}为用，得${relations.use.label}。`,
        sourceKeys: ["bodyUse"],
      },
    ],
  };
}

function relationSentence(relation, category) {
  const wording = CATEGORY_RELATION_TEXT[category] ?? CATEGORY_RELATION_TEXT.general;
  return `${relation.label}：${wording[relation.kind]}`;
}

function influenceSentence(relation, target, other) {
  const targetName = `${relation.targetLabel}${target.name}${target.element}`;
  const otherName = `${relation.otherLabel}${other.name}${other.element}`;
  return {
    "body-controls-other": `${relation.label}：${targetName}能制住${otherName}。`,
    "other-controls-body": `${relation.label}：${otherName}制住${targetName}。`,
    "body-generates-other": `${relation.label}：${targetName}生助${otherName}，自身有所耗泄。`,
    "other-generates-body": `${relation.label}：${otherName}生助${targetName}。`,
    same: `${relation.label}：${targetName}与${otherName}同气相扶。`,
  }[relation.kind];
}

function seasonalClause(relation, season, otherLabel) {
  if (season.state === "平") return `${otherLabel}在本月未列为旺或衰。`;
  if (relation.kind === "other-controls-body") {
    return season.state === "旺"
      ? `${otherLabel}当令，克制之势更重。`
      : `${otherLabel}失令，克制之势较轻。`;
  }
  if (relation.kind === "other-generates-body") {
    return season.state === "旺"
      ? `${otherLabel}当令，生助之势更实。`
      : `${otherLabel}失令，生助之势较弱。`;
  }
  return `${otherLabel}${season.state === "旺" ? "当令" : "失令"}。`;
}

function bodyMutualSentence(cast) {
  return `${influenceSentence(cast.relations.bodyMutualToBody, cast.body, cast.bodyMutual)} ${seasonalClause(
    cast.relations.bodyMutualToBody,
    cast.seasons.bodyMutual,
    "体互",
  )}`;
}

function useMutualSentence(cast) {
  const directRelation = cast.relations.useMutualToBody;
  const chainRelation = cast.relations.useMutualToUse;
  const effectOnUse = useMutualEffectOnUse(chainRelation);
  const chain = {
    supports: "这会使用卦之势更强。",
    weakens: "这会使用卦之势减弱。",
    restrained: "用互受制，不另作扶助或削弱用卦判断。",
  }[effectOnUse];
  return `${influenceSentence(directRelation, cast.body, cast.useMutual)} ${influenceSentence(
    chainRelation,
    cast.use,
    cast.useMutual,
  )} ${chain} ${seasonalClause(
    directRelation,
    cast.seasons.useMutual,
    "用互",
  )}`;
}

function sequenceText(currentTone, endingTone) {
  if (currentTone === "positive" && endingTone === "positive") return "当下与末后都偏吉，走势前后相承。";
  if (currentTone === "positive" && endingTone === "negative") return "先易后难，开头有利，末后转为受阻或耗损。";
  if (currentTone === "negative" && endingTone === "positive") return "先难后易，开头受阻，末后出现转机。";
  return "当下与末后都偏不利，前后都要防受制或耗损。";
}

function useMutualEffectOnUse(relation) {
  if (["other-generates-body", "same"].includes(relation.kind)) return "supports";
  if (["other-controls-body", "body-generates-other"].includes(relation.kind)) return "weakens";
  return "restrained";
}

function middleConclusion(cast) {
  const bodyMutualGood = cast.relations.bodyMutualToBody.tone === "positive";
  const useMutualGood = cast.relations.useMutualToBody.tone === "positive";
  const direct =
    bodyMutualGood === useMutualGood
      ? `中间体互、用互都${bodyMutualGood ? "有利于体卦" : "不利于体卦"}`
      : `中间体互${bodyMutualGood ? "有利" : "不利"}、用互${useMutualGood ? "有利" : "不利"}`;
  const effectOnUse = useMutualEffectOnUse(cast.relations.useMutualToUse);
  const chain =
    effectOnUse === "restrained"
      ? "用互受制，不另作扶助或削弱用卦判断"
      : `用互又${effectOnUse === "supports" ? "扶助" : "削弱"}用卦之势`;
  return `${direct}，${chain}`;
}

function partyConclusion(cast) {
  if (cast.body.element === cast.use.element) {
    return `体用同属${cast.body.element}，五处卦象中同党${cast.parties.body.count}处`;
  }
  if (cast.parties.body.count > cast.parties.use.count) {
    return cast.parties.body.declining === cast.parties.body.count
      ? `体党${cast.parties.body.count}处，虽多但都衰`
      : `体党${cast.parties.body.count}处，多于用党${cast.parties.use.count}处`;
  }
  if (cast.parties.use.count > cast.parties.body.count) {
    return `用党${cast.parties.use.count}处，多于体党${cast.parties.body.count}处`;
  }
  return `体党、用党各${cast.parties.body.count}处，数量相当`;
}

function seasonConclusion(cast) {
  return `月令上体${cast.seasons.body.state}、用${cast.seasons.use.state}、体互${cast.seasons.bodyMutual.state}、用互${cast.seasons.useMutual.state}、变${cast.seasons.changed.state}`;
}

function plainRelationText(relation, category) {
  const wording = CATEGORY_RELATION_TEXT[category] ?? CATEGORY_RELATION_TEXT.general;
  return wording[relation.kind].replace(/[。！？]+$/u, "");
}

function plainMiddleConclusion(cast) {
  const bodyMutualGood = cast.relations.bodyMutualToBody.tone === "positive";
  const useMutualGood = cast.relations.useMutualToBody.tone === "positive";
  const direct =
    bodyMutualGood === useMutualGood
      ? `两处都有${bodyMutualGood ? "助力" : "阻力"}`
      : "一处有助、一处有阻";
  const effectOnUse = useMutualEffectOnUse(cast.relations.useMutualToUse);
  const chain = {
    supports: "，其中一处还会让所问事情一方的力量变强",
    weakens: "，其中一处会让所问事情一方的力量变弱",
    restrained: "，其中一处还受到所问事情一方的制约",
  }[effectOnUse];
  return `中间${direct}${chain}`;
}

function directConclusion(cast, category) {
  return `直白地说：眼下，${plainRelationText(cast.relations.use, category)}；${plainMiddleConclusion(
    cast,
  )}；到最后，${plainRelationText(cast.relations.changed, category)}。`;
}

export function buildMeihuaAnalysis(cast, category = "general") {
  if (
    !cast?.relations?.use ||
    !cast?.relations?.bodyMutualToBody ||
    !cast?.relations?.useMutualToBody ||
    !cast?.relations?.useMutualToUse ||
    !cast?.relations?.changed
  ) {
    throw new TypeError("梅花卦记录不完整");
  }

  const bodySeasonText = cast.seasons.body.state === "平" ? "未列为旺或衰" : cast.seasons.body.state;

  return {
    current: `${relationSentence(cast.relations.use, category)} ${seasonalClause(
      cast.relations.use,
      cast.seasons.use,
      "用卦",
    )}`,
    middle: [bodyMutualSentence(cast), useMutualSentence(cast)],
    ending: `${relationSentence(cast.relations.changed, category)} ${seasonalClause(
      cast.relations.changed,
      cast.seasons.changed,
      "变卦",
    )}`,
    sequence: sequenceText(cast.relations.use.tone, cast.relations.changed.tone),
    balance: `依次看用卦、体互、用互和变卦；体卦在农历${cast.input.lunarMonth}月${bodySeasonText}。${middleConclusion(cast)}；${partyConclusion(cast)}；${seasonConclusion(cast)}。`,
    directConclusion: directConclusion(cast, category),
    sourceKeys: ["fiveElements", "bodyUse", "mutualRoles", "observation", "sequence", "season", "seasonRule", "partyRule"],
  };
}
