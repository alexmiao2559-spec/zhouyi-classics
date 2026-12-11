import {
  completeHexagram,
  completeLine,
  performChangeAt,
  splitPositionFromGesture,
} from "./dayan.js";
import { applyClassicExplanations } from "./classic-explanations.js";
import { applyDirectConclusions } from "./direct-conclusions.js";
import { buildPlainSummary } from "./plain-summary.js";
import { buildReadingSummary, selectReadings } from "./reading.js";

const dom = {
  form: document.querySelector("#cast-form"),
  question: document.querySelector("#question"),
  speed: document.querySelector("#speed"),
  button: document.querySelector("#cast-button"),
  status: document.querySelector("#status"),
  animation: document.querySelector("#animation"),
  animationProgress: document.querySelector("#animation-progress"),
  leftPile: document.querySelector("#left-pile"),
  rightPile: document.querySelector("#right-pile"),
  takenStalk: document.querySelector("#taken-stalk"),
  stepTitle: document.querySelector("#step-title"),
  stepDetail: document.querySelector("#step-detail"),
  removedCount: document.querySelector("#removed-count"),
  formedLines: document.querySelector("#formed-lines"),
  stalkStage: document.querySelector(".stalk-stage"),
  manualSplit: document.querySelector("#manual-split"),
  manualSplitCount: document.querySelector("#manual-split-count"),
  manualSplitPrompt: document.querySelector("#manual-split-prompt"),
  splitBundle: document.querySelector("#split-bundle"),
  results: document.querySelector("#results"),
  primaryName: document.querySelector("#primary-name"),
  primaryNumber: document.querySelector("#primary-number"),
  primaryDiagram: document.querySelector("#primary-diagram"),
  relatingName: document.querySelector("#relating-name"),
  relatingNumber: document.querySelector("#relating-number"),
  relatingDiagram: document.querySelector("#relating-diagram"),
  movingSummary: document.querySelector("#moving-summary"),
  movingLines: document.querySelector("#moving-lines"),
  primaryTextName: document.querySelector("#primary-text-name"),
  primaryJudgment: document.querySelector("#primary-judgment"),
  primarySource: document.querySelector("#primary-source"),
  movingTexts: document.querySelector("#moving-texts"),
  relatingTextName: document.querySelector("#relating-text-name"),
  relatingJudgment: document.querySelector("#relating-judgment"),
  relatingSource: document.querySelector("#relating-source"),
  readingRuleBadge: document.querySelector("#reading-rule-badge"),
  readingGuidance: document.querySelector("#reading-guidance"),
  selectedReadings: document.querySelector("#selected-readings"),
  readingRuleOriginal: document.querySelector("#reading-rule-original"),
  readingRuleNote: document.querySelector("#reading-rule-note"),
  readingRuleSource: document.querySelector("#reading-rule-source"),
  summaryQuestion: document.querySelector("#summary-question"),
  summaryContent: document.querySelector("#summary-content"),
};

const POSITION_NAMES = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
const LINE_NAMES = new Map([
  [6, "老阴"],
  [7, "少阳"],
  [8, "少阴"],
  [9, "老阳"],
]);
let hexagramsByBits = new Map();
let readingRulesByCount = new Map();
let dataReady = false;
let activeRun = 0;
let cancelPendingSplit = null;
let dataLoadError = null;

const dataPromise = loadAppData().catch((error) => {
  dataLoadError = error;
});

dom.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const runId = ++activeRun;
  const question = dom.question.value.trim();
  setBusy(true);
  setStatus("正在准备十八次亲手分蓍……");
  dom.results.hidden = true;

  try {
    await dataPromise;
    if (!dataReady) throw dataLoadError ?? new Error("古籍数据读取失败。");
    if (runId !== activeRun) return;

    resetAnimation();
    dom.animation.hidden = false;
    dom.animation.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    setStatus("请在叠放的草束上完成六爻十八次分蓍。");
    const cast = await castManually(runId);
    if (runId !== activeRun) return;
    validateCast(cast);

    renderResults(cast, question);
    dom.results.hidden = false;
    dom.results.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    dom.results.focus({ preventScroll: true });
    setStatus("本次十八次分蓍已完成，已按古籍取辞规则列出解析。");
  } catch (error) {
    if (runId !== activeRun) return;
    console.error(error);
    setStatus(error instanceof Error ? error.message : "起卦未完成，请重新打开页面后再试。", true);
  } finally {
    dom.manualSplit.hidden = true;
    dom.splitBundle.classList.remove("is-touching");
    if (runId === activeRun) setBusy(false);
  }
});

document.addEventListener("dayan:cancel", cancelDayanRun);

async function loadAppData() {
  try {
    const [zhouyiResponse, rulesResponse, explanationsResponse, conclusionsResponse] = await Promise.all([
      fetch("./data/zhouyi.json", { cache: "no-store" }),
      fetch("./data/dayan-reading-rules.json", { cache: "no-store" }),
      fetch("./data/classic-explanations.json", { cache: "no-store" }),
      fetch("./data/direct-conclusions.json", { cache: "no-store" }),
    ]);
    if (!zhouyiResponse.ok || !rulesResponse.ok || !explanationsResponse.ok || !conclusionsResponse.ok) {
      throw new Error(
        `古籍数据读取失败（周易 ${zhouyiResponse.status}；取辞规则 ${rulesResponse.status}；解释 ${explanationsResponse.status}；直白结论 ${conclusionsResponse.status}）。`,
      );
    }

    const [zhouyi, readingRules, explanations, conclusions] = await Promise.all([
      zhouyiResponse.json(),
      rulesResponse.json(),
      explanationsResponse.json(),
      conclusionsResponse.json(),
    ]);
    if (!zhouyi || !Array.isArray(zhouyi.hexagrams) || zhouyi.hexagrams.length !== 64) {
      throw new Error("古籍数据没有可用的卦象记录。");
    }
    if (!readingRules || !Array.isArray(readingRules.rules) || readingRules.rules.length !== 7) {
      throw new Error("古籍数据没有完整的零至六动爻取辞规则。");
    }
    applyClassicExplanations(zhouyi, readingRules, explanations);
    applyDirectConclusions(zhouyi, conclusions);

    hexagramsByBits = new Map(
      zhouyi.hexagrams
        .filter((item) => typeof item.bitsBottomUp === "string")
        .map((item) => [item.bitsBottomUp, item]),
    );
    readingRulesByCount = new Map(
      readingRules.rules.map((rule) => [rule.moving_count, rule]),
    );
    dataReady = true;
    setStatus("古籍数据已载入，可以开始起卦。");
  } catch (error) {
    const message =
      window.location.protocol === "file:"
        ? "请通过本地静态服务器打开本页，浏览器不能直接从 file:// 读取古籍数据。"
        : error instanceof Error
          ? error.message
          : "古籍数据读取失败。";
    setStatus(message, true);
    throw new Error(message, { cause: error });
  }
}

function validateCast(cast) {
  if (!cast || !Array.isArray(cast.lines) || cast.lines.length !== 6) {
    throw new Error("本次演算没有生成完整六爻。");
  }
  if (!/^[01]{6}$/.test(cast.primaryBits) || !/^[01]{6}$/.test(cast.relatingBits)) {
    throw new Error("本次演算没有生成有效卦象。");
  }

  cast.lines.forEach((line, index) => {
    if (line.position !== index + 1 || !Array.isArray(line.changes) || line.changes.length !== 3) {
      throw new Error(`第${index + 1}爻缺少完整的三变日志。`);
    }
    line.changes.forEach((change, changeIndex) => validateChange(change, index + 1, changeIndex + 1));
  });
}

function validateChange(change, position, step) {
  const fields = [
    "step",
    "current",
    "left",
    "right",
    "taken",
    "rightAfterTaken",
    "leftRemainder",
    "rightRemainder",
    "removed",
    "remaining",
  ];
  if (fields.some((field) => !Number.isInteger(change?.[field]))) {
    throw new Error(`第${position}爻第${step}变日志不完整。`);
  }
  const valid =
    change.step === step &&
    change.current === change.left + change.right &&
    change.rightAfterTaken === change.right - change.taken &&
    change.removed === change.taken + change.leftRemainder + change.rightRemainder &&
    change.remaining === change.current - change.removed;
  if (!valid) throw new Error(`第${position}爻第${step}变日志守恒校验未通过。`);
}

async function castManually(runId) {
  const lines = [];

  for (let position = 1; position <= 6; position += 1) {
    const changes = [];
    let current = 49;

    for (let step = 1; step <= 3; step += 1) {
      assertActiveRun(runId);
      const left = await requestManualSplit(current, position, step, runId);
      assertActiveRun(runId);
      const change = performChangeAt(current, step, left);
      changes.push(change);
      await animateConfirmedChange(change, position, runId);
      current = change.remaining;
    }

    const line = completeLine(position, changes);
    lines.push(line);
    appendFormedLine(line);
    const lineName = LINE_NAMES.get(line.value) ?? `${line.value}爻`;
    updateStep(
      `${POSITION_NAMES[position - 1]}已成`,
      `${line.value}：${lineName}${line.changing ? "，为动爻" : ""}。`,
      0,
    );
    await pause(animationSpeed() * 1.35);
  }

  dom.animationProgress.textContent = "六爻已成";
  dom.takenStalk.classList.remove("is-visible");
  return completeHexagram(lines, { inputMode: "manual" });
}

function requestManualSplit(current, position, step, runId) {
  const totalIndex = (position - 1) * 3 + step;
  const bundleToken = createBundleToken();

  renderDenseBundle(current, bundleToken);
  renderPiles(current, 0, false);
  dom.animationProgress.textContent = `第${position}爻 / 6 · 第${step}变 / 3`;
  dom.manualSplitCount.textContent = `第 ${totalIndex} 次 / 18`;
  dom.manualSplitPrompt.textContent =
    "蓍草已经密集叠成一束。请在草束上按住并随手划一下；分开前不会显示哪边多、哪边少。";
  updateStep(
    `${POSITION_NAMES[position - 1]} · 第${step}变`,
    "等待你在草束上信手一分。",
    null,
  );
  dom.manualSplit.hidden = false;
  dom.stalkStage.hidden = true;
  dom.splitBundle.focus({ preventScroll: true });

  return new Promise((resolve, reject) => {
    let pointerStart = null;
    let finished = false;

    const cleanup = () => {
      dom.splitBundle.removeEventListener("pointerdown", onPointerDown);
      dom.splitBundle.removeEventListener("pointerup", onPointerUp);
      dom.splitBundle.removeEventListener("pointercancel", onPointerCancel);
      dom.splitBundle.removeEventListener("keydown", onKeyDown);
      dom.splitBundle.classList.remove("is-touching");
      if (cancelPendingSplit === cancel) cancelPendingSplit = null;
    };

    const cancel = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error("本次起卦已取消。"));
    };

    const finish = (gesture) => {
      if (finished) return;
      finished = true;
      cleanup();
      try {
        assertActiveRun(runId);
        const left = splitPositionFromGesture(current, gesture, bundleToken);
        dom.manualSplit.hidden = true;
        dom.stalkStage.hidden = false;
        resolve(left);
      } catch (error) {
        reject(error);
      }
    };

    const onPointerDown = (event) => {
      if (event.button !== 0 && event.pointerType !== "touch") return;
      event.preventDefault();
      const rect = dom.splitBundle.getBoundingClientRect();
      pointerStart = {
        ...normalizedPointer(event, rect),
        startedAt: performance.now(),
        pointerId: event.pointerId,
      };
      dom.splitBundle.classList.add("is-touching");
      dom.splitBundle.setPointerCapture?.(event.pointerId);
    };

    const onPointerUp = (event) => {
      if (!pointerStart || event.pointerId !== pointerStart.pointerId) return;
      event.preventDefault();
      const rect = dom.splitBundle.getBoundingClientRect();
      const end = normalizedPointer(event, rect);
      finish({
        startX: pointerStart.x,
        startY: pointerStart.y,
        endX: end.x,
        endY: end.y,
        durationMs: performance.now() - pointerStart.startedAt,
      });
    };

    const onPointerCancel = () => {
      pointerStart = null;
      dom.splitBundle.classList.remove("is-touching");
    };

    const onKeyDown = (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const now = performance.now();
      finish({
        startX: now % 1000,
        startY: (now * 1.7) % 1000,
        endX: (now * 2.3) % 1000,
        endY: (now * 3.1) % 1000,
        durationMs: now % 700,
      });
    };

    dom.splitBundle.addEventListener("pointerdown", onPointerDown);
    dom.splitBundle.addEventListener("pointerup", onPointerUp);
    dom.splitBundle.addEventListener("pointercancel", onPointerCancel);
    dom.splitBundle.addEventListener("keydown", onKeyDown);
    cancelPendingSplit = cancel;
  });
}

async function animateConfirmedChange(change, position, runId) {
  const speed = reducedMotion() ? 16 : Number(dom.speed.value) || 190;
  assertActiveRun(runId);
  const prefix = `${POSITION_NAMES[position - 1]} · 第${change.step}变`;

  renderPiles(change.left, change.right, false);
  updateStep(prefix, `分而为二：左 ${change.left} 策，右 ${change.right} 策。`, 0);
  await pause(speed);

  assertActiveRun(runId);
  renderPiles(change.left, change.rightAfterTaken, true);
  updateStep(
    prefix,
    `右取 ${change.taken} 策；左余 ${change.leftRemainder} 策，右余 ${change.rightRemainder} 策。`,
    change.removed,
  );
  await pause(speed);

  assertActiveRun(runId);
  const leftKept = change.left - change.leftRemainder;
  const rightKept = change.rightAfterTaken - change.rightRemainder;
  renderPiles(leftKept, rightKept, false);
  updateStep(prefix, `本变共取出 ${change.removed} 策，余 ${change.remaining} 策。`, change.removed);
  await pause(speed);
}

function normalizedPointer(event, rect) {
  const width = Math.max(rect.width, 1);
  const height = Math.max(rect.height, 1);
  return {
    x: Math.max(0, Math.min(1000, ((event.clientX - rect.left) / width) * 1000)),
    y: Math.max(0, Math.min(1000, ((event.clientY - rect.top) / height) * 1000)),
  };
}

function createBundleToken() {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(3);
    globalThis.crypto.getRandomValues(values);
    return Array.from(values, (value) => value.toString(16).padStart(8, "0")).join("-");
  }
  return `${Date.now()}-${performance.now()}-${Math.random()}`;
}

function renderDenseBundle(count, bundleToken) {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const stalk = document.createElement("i");
    const noise = hashText(`${bundleToken}:${index}`);
    const noiseTwo = hashText(`${index}:${bundleToken}:shape`);
    stalk.className = "bundle-stalk";
    stalk.style.setProperty("--stalk-offset", `${(noise % 151) - 75}px`);
    stalk.style.setProperty("--stalk-rise", `${(noiseTwo % 17) - 8}px`);
    stalk.style.setProperty("--stalk-tilt", `${(noise % 17) - 8}deg`);
    stalk.style.setProperty("--stalk-height", `${145 + (noiseTwo % 30)}px`);
    stalk.style.zIndex = String(noise % count);
    fragment.append(stalk);
  }
  dom.splitBundle.replaceChildren(fragment);
}

function hashText(text) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function assertActiveRun(runId) {
  if (runId !== activeRun) throw new Error("本次起卦已取消。");
}

function cancelDayanRun() {
  activeRun += 1;
  cancelPendingSplit?.();
  cancelPendingSplit = null;
  dom.manualSplit.hidden = true;
  dom.splitBundle.classList.remove("is-touching");
  dom.splitBundle.replaceChildren();
  dom.animation.hidden = true;
  dom.results.hidden = true;
  setBusy(false);
  if (dataReady) setStatus("古籍数据已载入，可以开始起卦。");
}

function animationSpeed() {
  return reducedMotion() ? 16 : Number(dom.speed.value) || 190;
}

function resetAnimation() {
  dom.formedLines.replaceChildren();
  dom.animationProgress.textContent = "准备演算";
  dom.manualSplit.hidden = true;
  dom.stalkStage.hidden = true;
  dom.splitBundle.replaceChildren();
  updateStep("大衍起数", "每一变先由你分蓍，随后显示挂一、揲四、归奇。", null);
  renderPiles(49, 0, false);
}

function renderPiles(leftCount, rightCount, showTaken) {
  renderStalks(dom.leftPile, leftCount);
  renderStalks(dom.rightPile, rightCount);
  dom.takenStalk.classList.toggle("is-visible", showTaken);
}

function renderStalks(container, count) {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const stalk = document.createElement("i");
    stalk.className = "stalk";
    stalk.style.animationDelay = `${Math.min(index * 4, 100)}ms`;
    fragment.append(stalk);
  }
  container.replaceChildren(fragment);
}

function updateStep(title, detail, removed) {
  dom.stepTitle.textContent = title;
  dom.stepDetail.textContent = detail;
  dom.removedCount.textContent = Number.isInteger(removed) ? `本变取出 ${removed} 策` : "等待分蓍";
}

function appendFormedLine(line) {
  const item = document.createElement("div");
  item.className = "formed-line";

  const label = document.createElement("span");
  label.className = "formed-line-label";
  label.textContent = POSITION_NAMES[line.position - 1];

  const diagram = createYaoLine(line.value % 2 === 1, line.changing);
  const value = document.createElement("span");
  value.className = "formed-line-value";
  const lineName = LINE_NAMES.get(line.value);
  if (!lineName) throw new Error(`无法识别爻值：${line.value}`);
  value.textContent = `${line.value} · ${lineName}${line.changing ? " · 动" : ""}`;

  item.append(label, diagram, value);
  dom.formedLines.append(item);
}

function renderResults(cast, question) {
  const primary = hexagramsByBits.get(cast.primaryBits);
  const relating = hexagramsByBits.get(cast.relatingBits);
  if (!primary || !relating) throw new Error("古籍数据中找不到本次卦象，请检查卦象编码。");

  const movingPositions = Array.isArray(cast.movingLines)
    ? cast.movingLines
    : cast.lines.filter((line) => line.changing).map((line) => line.position);

  fillHexagramCard("primary", primary, movingPositions);
  fillHexagramCard("relating", relating, []);
  renderMovingSummary(cast.lines, movingPositions);

  renderClassicPassage(dom.primaryJudgment, primary.judgment);
  dom.primaryTextName.textContent = hexagramTitle(primary);
  renderSource(dom.primarySource, primary.judgment);

  renderClassicPassage(dom.relatingJudgment, relating.judgment);
  dom.relatingTextName.textContent = hexagramTitle(relating);
  renderSource(dom.relatingSource, relating.judgment);
  renderMovingTexts(primary, movingPositions);
  const { selected, rule } = renderReadingRule(cast, primary, relating, movingPositions);
  renderSummary(
    buildReadingSummary(cast, primary, relating, selected, question, rule),
    buildPlainSummary(cast, primary, relating, selected, question),
  );
}

function renderReadingRule(cast, primary, relating, movingPositions) {
  const rule = readingRulesByCount.get(movingPositions.length);
  if (!rule) throw new Error(`缺少${movingPositions.length}个动爻对应的取辞规则。`);

  const selected = selectReadings(cast, primary, relating, rule);
  dom.readingRuleBadge.textContent = `${movingPositions.length}个动爻`;
  dom.readingGuidance.textContent = selected.guidance;
  renderClassicPassage(dom.readingRuleOriginal, rule);
  dom.readingRuleNote.textContent = "";
  dom.readingRuleNote.hidden = true;
  renderSource(dom.readingRuleSource, rule);

  const fragment = document.createDocumentFragment();
  const hasSeveralItems = selected.items.length > 1;
  selected.items.forEach((item) => {
    const article = document.createElement("article");
    article.className = `selected-reading${hasSeveralItems && item.emphasized ? " is-primary" : ""}`;

    const heading = document.createElement("h3");
    heading.textContent = item.heading;
    if (hasSeveralItems && item.emphasized) {
      heading.append(createTextElement("span", "为主", "primary-reading-label"));
    }

    const quote = document.createElement("blockquote");
    quote.className = "classic-text";
    article.append(heading, quote);
    renderClassicPassage(quote, item.passage);

    const source = document.createElement("div");
    source.className = "source-box";
    renderSource(source, item.passage);
    article.append(source);
    renderClassicExplanations(article, item.explanations);
    fragment.append(article);
  });
  dom.selectedReadings.replaceChildren(fragment);
  return { selected, rule };
}

function renderSummary(summary, plainSummary) {
  dom.summaryQuestion.textContent = summary.question;

  const fragment = document.createDocumentFragment();
  const plain = document.createElement("article");
  plain.className = "summary-decision plain-summary";
  plain.append(createTextElement("p", plainSummary.contextText ?? plainSummary.text));
  fragment.append(plain);

  const decision = document.createElement("article");
  decision.className = "summary-decision";
  decision.append(
    createTextElement("h3", "取辞规则"),
    createTextElement("p", summary.decision),
  );
  if (summary.selectionRule) {
    const source = document.createElement("div");
    source.className = "source-box";
    renderSource(source, summary.selectionRule);
    decision.append(source);
  }
  fragment.append(decision);

  const focus = document.createElement("article");
  focus.className = "summary-block";
  focus.append(createTextElement("h3", "对应原文"));
  const hasSeveralItems = summary.focus.length > 1;
  summary.focus.forEach((item) => focus.append(renderSummaryFocus(item, hasSeveralItems)));
  fragment.append(focus);

  if (!plainSummary.directConclusion) {
    throw new Error("本次取辞没有可用的直白结论。");
  }
  const directConclusion = document.createElement("article");
  directConclusion.className = "summary-direct-conclusion";
  directConclusion.append(createTextElement("p", plainSummary.directConclusion));
  fragment.append(directConclusion);
  dom.summaryContent.replaceChildren(fragment);
}

function renderSummaryFocus(item, showEmphasis) {
  const article = document.createElement("section");
  article.className = `summary-passage${showEmphasis && item.emphasized ? " is-primary" : ""}`;
  const heading = createTextElement("h4", item.heading);
  if (showEmphasis && item.emphasized) {
    heading.append(createTextElement("span", "为主", "primary-reading-label"));
  }
  article.append(heading);

  const quote = document.createElement("blockquote");
  quote.className = "classic-text";
  article.append(quote);
  renderClassicPassage(quote, item.passage);

  const source = document.createElement("div");
  source.className = "source-box";
  renderSource(source, item.passage);
  article.append(source);

  return article;
}

function renderClassicExplanations(container, explanations, heading = "古籍释义（彖传／象传）") {
  const section = document.createElement("section");
  section.className = "classic-explanations";
  section.append(createTextElement("p", heading, "card-label"));

  explanations.forEach(({ label, passage }) => {
    const item = document.createElement("div");
    item.className = "classic-explanation";
    item.append(createTextElement("h4", label));

    const quote = document.createElement("blockquote");
    quote.className = "classic-text";
    item.append(quote);
    renderClassicPassage(quote, passage);

    if (passage) {
      const source = document.createElement("div");
      source.className = "source-box";
      renderSource(source, passage);
      item.append(source);
    }
    section.append(item);
  });
  container.append(section);
}

function fillHexagramCard(kind, hexagram, movingPositions) {
  const name = dom[`${kind}Name`];
  const number = dom[`${kind}Number`];
  const diagram = dom[`${kind}Diagram`];
  if (!hexagram.name || !Number.isInteger(hexagram.number)) {
    throw new Error("本次卦象缺少卦名或卦序，请检查古籍数据。");
  }
  name.textContent = hexagram.name;
  number.textContent = `第 ${hexagram.number} 卦`;
  renderHexagramDiagram(diagram, hexagram.bitsBottomUp, movingPositions);
}

function renderHexagramDiagram(container, bitsBottomUp, movingPositions) {
  const fragment = document.createDocumentFragment();
  Array.from(bitsBottomUp).forEach((bit, index) => {
    fragment.append(createYaoLine(bit === "1", movingPositions.includes(index + 1)));
  });
  container.replaceChildren(fragment);
}

function createYaoLine(isYang, isMoving) {
  const line = document.createElement("div");
  line.className = `yao-line ${isYang ? "yang" : "yin"}${isMoving ? " is-moving" : ""}`;
  if (isMoving) {
    const mark = document.createElement("span");
    mark.textContent = "○";
    mark.setAttribute("aria-label", "动爻");
    line.append(mark);
  }
  return line;
}

function renderMovingSummary(lines, movingPositions) {
  if (movingPositions.length === 0) {
    dom.movingSummary.textContent = "无动爻";
    dom.movingLines.replaceChildren(createTextElement("p", "本卦即之卦。", "moving-chip"));
    return;
  }

  dom.movingSummary.textContent = movingPositions.map((position) => POSITION_NAMES[position - 1]).join("、");
  const fragment = document.createDocumentFragment();
  movingPositions.forEach((position) => {
    const line = lines[position - 1];
    const lineName = LINE_NAMES.get(line.value);
    if (!lineName) throw new Error(`无法识别爻值：${line.value}`);
    fragment.append(
      createTextElement(
        "div",
        `${POSITION_NAMES[position - 1]} · ${line.value} · ${lineName}`,
        "moving-chip",
      ),
    );
  });
  dom.movingLines.replaceChildren(fragment);
}

function renderMovingTexts(primary, movingPositions) {
  if (movingPositions.length === 0) {
    dom.movingTexts.replaceChildren(createTextElement("p", "本次无动爻，不另列爻辞。", "pending-text"));
    return;
  }

  const linesByPosition = new Map(
    Array.isArray(primary.lines) ? primary.lines.map((line) => [line.position, line]) : [],
  );
  const fragment = document.createDocumentFragment();
  movingPositions.forEach((position) => {
    const passage = linesByPosition.get(position);
    const article = document.createElement("article");
    article.className = "moving-text-item";
    article.append(createTextElement("h4", POSITION_NAMES[position - 1]));

    const quote = document.createElement("blockquote");
    quote.className = "classic-text";
    article.append(quote);
    renderClassicPassage(quote, passage);

    const source = document.createElement("div");
    source.className = "source-box";
    renderSource(source, passage);
    article.append(source);
    fragment.append(article);
  });
  dom.movingTexts.replaceChildren(fragment);
}

function renderClassicPassage(element, passage) {
  const originalText = typeof passage?.original_text === "string" ? passage.original_text.trim() : "";
  const explanation =
    typeof passage?.plain_explanation === "string" ? passage.plain_explanation.trim() : "";
  if (!originalText) {
    throw new Error("这段古文缺少原文，请检查古籍数据。");
  }
  element.textContent = originalText;
  element.classList.remove("is-pending");

  if (!explanation) {
    throw new Error("这段古文缺少解释，请检查解释数据。");
  }

  const explanationElement = document.createElement("p");
  explanationElement.className = "classic-plain-explanation";
  explanationElement.append(
    createTextElement("span", "解释：", "classic-plain-label"),
    document.createTextNode(explanation),
  );

  const currentExplanation = element.nextElementSibling;
  if (currentExplanation?.classList.contains("classic-plain-explanation")) {
    currentExplanation.replaceWith(explanationElement);
  } else {
    element.after(explanationElement);
  }
}

function renderSource(container, passage) {
  const line = document.createElement("p");
  line.className = "source-summary";
  line.textContent = `${formatWorkTitle(passage?.work_id)} · ${conciseLocation(passage?.location)}`;
  container.replaceChildren(line);
}

function formatWorkTitle(workId) {
  return {
    zhouyi: "《周易》",
    "yixue-qimeng-tongshi": "《易学启蒙通释》",
  }[workId] ?? "古籍出处";
}

function conciseLocation(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("这段古文缺少篇章位置，请检查古籍数据。");
  }
  return value
    .split("；")
    .filter((part) => !/^wikitext/u.test(part))
    .map((part) => part.replace(/^周易\//u, ""))
    .join(" · ");
}

function hexagramTitle(hexagram) {
  if (!hexagram.name || !Number.isInteger(hexagram.number)) {
    throw new Error("本次卦象缺少卦名或卦序，请检查古籍数据。");
  }
  return `第${hexagram.number}卦 · ${hexagram.name}`;
}

function createTextElement(tagName, text, className) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function setBusy(busy) {
  dom.button.disabled = busy || !dataReady;
  dom.button.textContent = busy ? "正在演算" : "开始起卦";
}

function setStatus(message, isError = false) {
  dom.status.textContent = message;
  dom.status.classList.toggle("is-error", isError);
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function pause(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}
