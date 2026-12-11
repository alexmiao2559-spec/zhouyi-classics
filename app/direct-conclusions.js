function selectablePassages(zhouyi) {
  if (!zhouyi || !Array.isArray(zhouyi.hexagrams)) {
    throw new Error("缺少可供生成直白结论的《周易》数据。");
  }

  return zhouyi.hexagrams.flatMap((hexagram) => [
    hexagram.judgment,
    ...(Array.isArray(hexagram.lines) ? hexagram.lines : []),
    ...(Array.isArray(hexagram.special_lines) ? hexagram.special_lines : []),
  ]);
}

function normalizedText(value) {
  return String(value).replace(/[\s，。！？；：“”‘’、]/gu, "");
}

function validateConclusion(id, conclusion, passage) {
  if (typeof conclusion !== "string" || conclusion.trim() !== conclusion || conclusion.length < 6) {
    throw new Error(`${id}的直白结论缺失或不完整。`);
  }
  if (/[\r\n]/u.test(conclusion)) {
    throw new Error(`${id}的直白结论不能分段。`);
  }
  if (!/[。！？]$/u.test(conclusion) || (conclusion.match(/[。！？]/gu) ?? []).length !== 1) {
    throw new Error(`${id}的直白结论必须是一句话。`);
  }
  if (/本卦为|主题是|原文(?:直接)?判断词|转向|这句话|此句|待核|暂无|注定|必然|肯定|一定会|保证/u.test(conclusion)) {
    throw new Error(`${id}的直白结论含有套话或宿命化措辞。`);
  }
  if (conclusion === passage?.plain_explanation) {
    throw new Error(`${id}的直白结论不能直接重复已有解释。`);
  }
  if (normalizedText(conclusion) === normalizedText(passage?.original_text)) {
    throw new Error(`${id}的直白结论不能照抄古文。`);
  }
}

/**
 * 将逐条编写的直白结论绑定到实际可被取出的卦辞、爻辞、用九和用六。
 */
export function applyDirectConclusions(zhouyi, conclusions) {
  if (conclusions?.schema_version !== 1 || !conclusions.passages) {
    throw new Error("直白结论数据格式不正确。");
  }

  const passages = selectablePassages(zhouyi);
  const expectedIds = new Set(passages.map((passage) => passage?.passage_id));
  const actualIds = Object.keys(conclusions.passages);
  const missingIds = [...expectedIds].filter((id) => !Object.hasOwn(conclusions.passages, id));
  const extraIds = actualIds.filter((id) => !expectedIds.has(id));

  if (missingIds.length > 0) {
    throw new Error(`直白结论缺少${missingIds.length}条：${missingIds.slice(0, 3).join("、")}`);
  }
  if (extraIds.length > 0) {
    throw new Error(`直白结论含有${extraIds.length}条无对应取辞项的记录：${extraIds.slice(0, 3).join("、")}`);
  }

  passages.forEach((passage) => {
    const id = passage?.passage_id;
    if (!id) throw new Error("实际取辞项缺少唯一编号，无法绑定直白结论。");
    const conclusion = conclusions.passages[id];
    validateConclusion(id, conclusion, passage);
    passage.direct_conclusion = conclusion;
  });

  return zhouyi;
}
