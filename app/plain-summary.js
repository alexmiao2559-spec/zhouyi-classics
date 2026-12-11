const HEXAGRAM_THEMES = Object.freeze([
  null,
  "主动进取，持续自强",
  "顺势承载，厚重包容",
  "开端艰难，先立根基",
  "启蒙求知，先辨方向",
  "等待时机，备而后动",
  "争议冲突，慎争求和",
  "组织众人，纪律统率",
  "亲近协作，择善相从",
  "小有积蓄，耐心蓄势",
  "谨慎践行，守礼知险",
  "上下相通，安定顺畅",
  "上下不交，闭塞待变",
  "求同协作，公正无私",
  "成果丰盛，守成惜福",
  "谦逊自持，有成不居",
  "顺势而动，喜中有备",
  "随时而行，择善相从",
  "整治积弊，修复失序",
  "临事而治，亲近督导",
  "观察审度，以身示范",
  "果断除障，明断刑罚",
  "修饰文采，质胜于文",
  "衰退剥落，守静避损",
  "回归正道，转机初生",
  "守正无妄，不存侥幸",
  "积蓄实力，止而后进",
  "养正慎言，节制饮食",
  "负担过重，及时支撑",
  "重重险阻，守信渡险",
  "依附光明，明察持正",
  "相互感应，以诚相通",
  "长久经营，守常有变",
  "适时退避，远害保全",
  "力量壮盛，戒躁守正",
  "逐步上进，以明出治",
  "光明受伤，韬晦自守",
  "齐家有序，各守其位",
  "意见相背，求小同存大异",
  "行路艰难，反身修德",
  "困难缓解，及时善后",
  "减损有度，去繁存实",
  "增益共享，见善即行",
  "果断决除，公开而戒躁",
  "意外相遇，防微杜渐",
  "聚合众力，以诚凝聚",
  "循序上升，积小成大",
  "处境受困，守志待时",
  "根本资源，修井养民",
  "革除旧弊，时机与诚信并重",
  "鼎新定制，养贤成事",
  "变动震荡，戒惧修省",
  "适可而止，动静得宜",
  "循序渐进，稳步成事",
  "关系失序，慎始正位",
  "盛大充盈，居盛虑衰",
  "客居在外，谨慎守分",
  "柔顺深入，反复申命",
  "和悦沟通，真诚相劝",
  "涣散离析，重建共同中心",
  "建立节度，不过分约束",
  "内在诚信，以诚取信",
  "小事可行，大事宜慎",
  "事情已成，防乱于终",
  "事情未成，审慎完成最后一步",
]);

const DIRECT_JUDGMENT_PATTERN =
  /元吉|大吉|无咎|無咎|悔亡|不利|勿用|有悔|吉|凶|悔|吝|厉|厲|亨|利|贞|貞/gu;

const POSITIVE_TERMS = new Set(["元吉", "大吉", "吉", "无咎", "無咎", "悔亡", "亨", "利"]);
const WARNING_TERMS = new Set(["凶", "不利", "勿用", "有悔", "悔", "吝", "厉", "厲"]);

function passageText(item) {
  return item?.passage?.original_text ?? "";
}

function unique(items) {
  return [...new Set(items)];
}

function extractJudgmentTerms(items) {
  return unique(
    items.flatMap((item) => passageText(item).match(DIRECT_JUDGMENT_PATTERN) ?? []),
  );
}

function judgmentInPlainChinese(terms) {
  const hasPositive = terms.some((term) => POSITIVE_TERMS.has(term));
  const hasWarning = terms.some((term) => WARNING_TERMS.has(term));

  if (hasPositive && hasWarning) {
    return "原文有利有戒，机会与限制要同时看。";
  }
  if (hasWarning) {
    return "原文带有警戒，当前做法不宜贸然推进。";
  }
  if (hasPositive) {
    return "原文判断偏正面，是否有利仍取决于原文所写的条件。";
  }
  if (terms.some((term) => term === "贞" || term === "貞")) {
    return "原文强调守正与坚持，重点在做法是否得当。";
  }
  return "原文没有直接的吉凶判断词，重点在所写的处境和行动边界。";
}

function hexagramTheme(hexagram) {
  const theme = HEXAGRAM_THEMES[hexagram?.number];
  if (!theme) {
    throw new Error("缺少本卦主题。");
  }
  return theme;
}

function conclusionBody(item) {
  const value = item?.passage?.direct_conclusion;
  if (typeof value !== "string" || value.trim() === "") return null;
  return value.trim().replace(/[。！？]+$/u, "");
}

function buildDirectConclusion(items, movingCount) {
  const bodies = items.map(conclusionBody);
  const hasAny = bodies.some(Boolean);
  if (!hasAny) return null;
  if (bodies.some((body) => !body)) {
    throw new Error("本次取辞项缺少直白结论。");
  }

  if (bodies.length === 1) {
    return `直白说：${bodies[0]}。`;
  }

  if (movingCount === 3 && bodies.length === 2 && !items.some((item) => item.emphasized)) {
    return `直白说：眼下看，${bodies[0]}；变化之后，${bodies[1]}。`;
  }

  const emphasizedIndex = items.findIndex((item) => item.emphasized);
  const ordered = emphasizedIndex >= 0
    ? [bodies[emphasizedIndex], ...bodies.filter((_, index) => index !== emphasizedIndex)]
    : bodies;
  return `直白说：${ordered[0]}；同时，${ordered.slice(1).join("；同时，")}。`;
}

/**
 * 将既定取辞结果整理成简短解析。它只解释本次卦象与取辞重点，
 * 不改动或重新选择 selected.items，也不把卦象写成必然发生的事实。
 */
export function buildPlainSummary(cast, primary, relating, selected, question = "") {
  const movingCount = Array.isArray(cast?.movingLines) ? cast.movingLines.length : 0;
  const items = Array.isArray(selected?.items) ? selected.items : [];
  if (!primary || !selected || items.length === 0) {
    throw new Error("缺少生成解析所需的卦象或取辞结果。");
  }

  const primaryTheme = hexagramTheme(primary);
  const judgmentTerms = extractJudgmentTerms(items);
  const focus = items.map((item) => ({
    key: item.key,
    heading: item.heading,
    emphasized: Boolean(item.emphasized),
  }));
  const plainJudgment = judgmentInPlainChinese(judgmentTerms);
  const change = movingCount > 0
    ? {
        from: `${primary.name}卦：${primaryTheme}`,
        to: `${relating.name}卦：${hexagramTheme(relating)}`,
        text: `有动爻，解读重点由“${primaryTheme}”转向“${hexagramTheme(relating)}”。`,
      }
    : null;

  const parts = [];
  const normalizedQuestion = typeof question === "string" ? question.trim() : "";
  parts.push(`本卦为${primary.name}卦，主题是“${primaryTheme}”。`);
  parts.push(
    judgmentTerms.length > 0
      ? `原文直接判断词：${judgmentTerms.join("、")}。${plainJudgment}`
      : plainJudgment,
  );
  if (change) {
    parts.push(change.text);
  }

  const contextText = parts.join("");
  const directConclusion = buildDirectConclusion(items, movingCount);
  if (directConclusion) parts.push(directConclusion);

  return {
    question: normalizedQuestion || null,
    movingCount,
    primary: {
      number: primary.number,
      name: primary.name,
      theme: primaryTheme,
    },
    focus,
    judgmentTerms,
    plainJudgment,
    change,
    contextText,
    directConclusion,
    text: parts.join(""),
  };
}

export function getHexagramTheme(number) {
  return HEXAGRAM_THEMES[number] ?? null;
}
