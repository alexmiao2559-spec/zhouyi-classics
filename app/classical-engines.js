import { BIRTH_CYCLE_ENGINES } from "./engines/birth-cycles.js";
import { CHART_PLACE_REFERENCE_ENGINES } from "./engines/charts-place-reference.js";
import { QUESTION_IMPLEMENT_ENGINES } from "./engines/question-implements.js";
import { ZHANCHA_ENGINE } from "./engines/zhancha.js";

export const CLASSICAL_ENGINES = Object.freeze({
  ...QUESTION_IMPLEMENT_ENGINES,
  ...BIRTH_CYCLE_ENGINES,
  ...CHART_PLACE_REFERENCE_ENGINES,
  zhancha: ZHANCHA_ENGINE,
});

export function runClassicalMethod(methodId, inputs, context = {}) {
  const engine = CLASSICAL_ENGINES[methodId];
  if (!engine) throw new RangeError(`未找到玩法：${methodId}`);

  const output = engine.run(inputs, {
    random: context.random ?? Math.random,
    now: context.now ?? (() => new Date()),
  });
  return validateOutput(methodId, output);
}

function validateOutput(methodId, output) {
  if (!output || typeof output !== "object") throw new TypeError(`${methodId} 没有生成结果`);
  requireList(methodId, output.stages, "演算步骤");
  requireText(methodId, output.result?.title, "结果标题");
  requireText(methodId, output.result?.subtitle, "结果摘要");
  requireList(methodId, output.result?.items, "结果项目");
  requireList(methodId, output.passages, "古籍原文");
  requireList(methodId, output.analysis?.paragraphs, "解析");
  requireText(methodId, output.analysis?.direct, "直白结论");
  return output;
}

function requireList(methodId, value, field) {
  if (!Array.isArray(value) || value.length === 0) throw new TypeError(`${methodId} 缺少${field}`);
}

function requireText(methodId, value, field) {
  if (typeof value !== "string" || value.trim() === "") throw new TypeError(`${methodId} 缺少${field}`);
}
