function zhouyiPassages(zhouyi) {
  if (!zhouyi || !Array.isArray(zhouyi.hexagrams)) {
    throw new Error("缺少可供解释的《周易》数据。");
  }

  return zhouyi.hexagrams.flatMap((hexagram) => [
    hexagram.judgment,
    hexagram.tuan,
    hexagram.great_image,
    ...(Array.isArray(hexagram.lines)
      ? hexagram.lines.flatMap((line) => [line, line.line_image])
      : []),
    ...(Array.isArray(hexagram.special_lines)
      ? hexagram.special_lines.flatMap((line) => [line, line.line_image])
      : []),
  ]);
}
function readingRuleExplanationId(rule) {
  return `yixue-qimeng-tongshi.kaobian-zhan.moving-count-${rule?.moving_count}`;
}

function validateExplanation(id, explanation) {
  if (typeof explanation !== "string" || explanation.trim() !== explanation || explanation.length < 8) {
    throw new Error(`${id}的解释缺失或不完整。`);
  }
  if (/[\r\n]/u.test(explanation)) {
    throw new Error(`${id}的解释不能分段。`);
  }
  if (!/[。！？]$/u.test(explanation) || (explanation.match(/[。！？]/gu) ?? []).length !== 1) {
    throw new Error(`${id}的解释必须是一句话。`);
  }
}

/**
 * 将独立保存的现代解释绑定到古籍数据；解释数据不写回古籍转录层。
 */
export function applyClassicExplanations(zhouyi, readingRules, explanations) {
  if (!readingRules || !Array.isArray(readingRules.rules)) {
    throw new Error("缺少可供解释的《考变占》数据。");
  }
  if (explanations?.schema_version !== 1 || !explanations.passages) {
    throw new Error("古文解释数据格式不正确。");
  }

  const passages = zhouyiPassages(zhouyi);
  const targets = [
    ...passages.map((passage) => ({ id: passage?.passage_id, target: passage })),
    ...readingRules.rules.map((rule) => ({ id: readingRuleExplanationId(rule), target: rule })),
  ];
  const expectedIds = new Set(targets.map(({ id }) => id));
  const actualIds = Object.keys(explanations.passages);

  const missingIds = [...expectedIds].filter((id) => !Object.hasOwn(explanations.passages, id));
  if (missingIds.length > 0) {
    throw new Error(`古文解释缺少${missingIds.length}条：${missingIds.slice(0, 3).join("、")}`);
  }

  const extraIds = actualIds.filter((id) => !expectedIds.has(id));
  if (extraIds.length > 0) {
    throw new Error(`古文解释含有${extraIds.length}条无对应原文的记录：${extraIds.slice(0, 3).join("、")}`);
  }

  targets.forEach(({ id, target }) => {
    if (!id || !target) throw new Error("古籍段落缺少唯一编号，无法绑定解释。");
    const explanation = explanations.passages[id];
    validateExplanation(id, explanation);
    target.plain_explanation = explanation;
  });

  return { zhouyi, readingRules };
}
