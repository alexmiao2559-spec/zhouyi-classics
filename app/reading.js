const POSITION_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];

function lineAt(hexagram, position) {
  return hexagram?.lines?.find((line) => line.position === position) ?? null;
}

function specialLine(hexagram, selector) {
  return hexagram?.special_lines?.find((line) => line.selector === selector) ?? null;
}

function readingItem(key, heading, passage, emphasized = false, explanations = []) {
  return { key, heading, passage, emphasized, explanations };
}

function judgmentItem(key, heading, hexagram, emphasized = false) {
  return readingItem(key, heading, hexagram.judgment, emphasized, [
    { label: "彖传", passage: hexagram.tuan ?? null },
    { label: "象传·大象", passage: hexagram.great_image ?? null },
  ]);
}

function lineItem(key, heading, line, emphasized = false) {
  return readingItem(key, heading, line, emphasized, [
    { label: "象传·小象", passage: line?.line_image ?? null },
  ]);
}

function overview(hexagram) {
  return {
    name: hexagram.name,
    number: hexagram.number,
    passages: [
      { label: "卦辞", passage: hexagram.judgment ?? null },
      { label: "彖传", passage: hexagram.tuan ?? null },
      { label: "象传·大象", passage: hexagram.great_image ?? null },
    ],
  };
}

export function buildReadingSummary(
  cast,
  primary,
  relating,
  selected,
  question = "",
  selectionRule = null,
) {
  const movingCount = Array.isArray(cast.movingLines) ? cast.movingLines.length : 0;

  return {
    question: typeof question === "string" && question.trim() ? question.trim() : "未填写",
    decision: selected.guidance,
    focus: selected.items,
    unresolved: selected.unresolved ?? null,
    selectionRule,
    primary: overview(primary),
    relating: movingCount > 0 ? overview(relating) : null,
  };
}

export function selectReadings(cast, primary, relating, rule) {
  const movingPositions = [...cast.movingLines].sort((a, b) => a - b);
  const movingCount = movingPositions.length;
  if (rule?.moving_count !== movingCount) {
    throw new Error("取辞规则与本次动爻数量不一致。");
  }

  const unchangedPositions = [1, 2, 3, 4, 5, 6].filter(
    (position) => !movingPositions.includes(position),
  );

  if (movingCount === 0) {
    return {
      guidance: "本次无动爻，按《考变占》取本卦卦辞。",
      items: [judgmentItem("primary-judgment", "本卦卦辞", primary, true)],
    };
  }

  if (movingCount === 1) {
    const position = movingPositions[0];
    return {
      guidance: `本次一爻动，按《考变占》取本卦${POSITION_NAMES[position - 1]}爻辞。`,
      items: [
        lineItem(
          `primary-line-${position}`,
          `本卦${POSITION_NAMES[position - 1]}爻辞`,
          lineAt(primary, position),
          true,
        ),
      ],
    };
  }

  if (movingCount === 2) {
    const emphasizedPosition = Math.max(...movingPositions);
    return {
      guidance: `本次二爻动，按《考变占》取本卦两条动爻爻辞，以上爻${POSITION_NAMES[emphasizedPosition - 1]}为主。`,
      items: movingPositions.map((position) =>
        lineItem(
          `primary-line-${position}`,
          `本卦${POSITION_NAMES[position - 1]}爻辞`,
          lineAt(primary, position),
          position === emphasizedPosition,
        ),
      ),
    };
  }

  if (movingCount === 3) {
    return {
      guidance:
        "本次三爻动，按《考变占》并看本卦与之卦卦辞：本卦为贞，之卦为悔。",
      items: [
        judgmentItem("primary-judgment", "本卦卦辞（贞）", primary),
        judgmentItem("relating-judgment", "之卦卦辞（悔）", relating),
      ],
      unresolved: "three_moving_transition_ordinal_1_to_20",
    };
  }

  if (movingCount === 4) {
    const emphasizedPosition = Math.min(...unchangedPositions);
    return {
      guidance: `本次四爻动，按《考变占》取之卦两条不变爻爻辞，以下爻${POSITION_NAMES[emphasizedPosition - 1]}为主。`,
      items: unchangedPositions.map((position) =>
        lineItem(
          `relating-line-${position}`,
          `之卦${POSITION_NAMES[position - 1]}爻辞`,
          lineAt(relating, position),
          position === emphasizedPosition,
        ),
      ),
    };
  }

  if (movingCount === 5) {
    const position = unchangedPositions[0];
    return {
      guidance: `本次五爻动，按《考变占》取之卦唯一不变的${POSITION_NAMES[position - 1]}爻辞。`,
      items: [
        lineItem(
          `relating-line-${position}`,
          `之卦${POSITION_NAMES[position - 1]}爻辞`,
          lineAt(relating, position),
          true,
        ),
      ],
    };
  }

  if (primary.number === 1 || primary.number === 2) {
    const selector = primary.number === 1 ? "use_nine" : "use_six";
    const label = primary.number === 1 ? "用九" : "用六";
    return {
      guidance: `本次六爻全动且本卦为${primary.name}，按《考变占》取${label}。`,
      items: [
        lineItem(
          `primary-${selector}`,
          `本卦${label}`,
          specialLine(primary, selector),
          true,
        ),
      ],
    };
  }

  return {
    guidance: "本次六爻全动，按《考变占》取之卦卦辞。",
    items: [judgmentItem("relating-judgment", "之卦卦辞", relating, true)],
  };
}
