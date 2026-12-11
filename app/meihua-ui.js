import { buildMeihuaAnalysis, castByLunarTime } from "./meihua.js";
import { parseGregorianDateTime } from "./engines/calendar.js";

const dom = {
  form: document.querySelector("#meihua-form"),
  category: document.querySelector("#meihua-category"),
  datetime: document.querySelector("#meihua-datetime"),
  speed: document.querySelector("#meihua-speed"),
  start: document.querySelector("#meihua-start"),
  status: document.querySelector("#meihua-status"),
  animation: document.querySelector("#meihua-animation"),
  progress: document.querySelector("#meihua-progress"),
  numberStage: document.querySelector("#meihua-number-stage"),
  steps: document.querySelector("#meihua-steps"),
  results: document.querySelector("#meihua-results"),
  primaryName: document.querySelector("#meihua-primary-name"),
  primaryDetail: document.querySelector("#meihua-primary-detail"),
  primaryDiagram: document.querySelector("#meihua-primary-diagram"),
  mutualName: document.querySelector("#meihua-mutual-name"),
  mutualDetail: document.querySelector("#meihua-mutual-detail"),
  mutualDiagram: document.querySelector("#meihua-mutual-diagram"),
  changedName: document.querySelector("#meihua-changed-name"),
  changedDetail: document.querySelector("#meihua-changed-detail"),
  changedDiagram: document.querySelector("#meihua-changed-diagram"),
  movingBadge: document.querySelector("#meihua-moving-badge"),
  relations: document.querySelector("#meihua-relations"),
  categoryHeading: document.querySelector("#meihua-category-heading"),
  categoryOriginal: document.querySelector("#meihua-category-original"),
  categoryExplanation: document.querySelector("#meihua-category-explanation"),
  categorySource: document.querySelector("#meihua-category-source"),
  question: document.querySelector("#meihua-question"),
  analysis: document.querySelector("#meihua-analysis"),
};

let classics;
let hexagramsByBits;
let dataReady = false;
let runToken = 0;

dom.start.disabled = true;
dom.form.addEventListener("submit", startCast);
document.addEventListener("meihua:cancel", cancelRun);

loadData();

async function loadData() {
  try {
    const [meihuaData, zhouyiData] = await Promise.all([
      fetchJson("./data/meihua.json"),
      fetchJson("./data/zhouyi.json"),
    ]);
    classics = meihuaData;
    hexagramsByBits = new Map(zhouyiData.hexagrams.map((item) => [item.bitsBottomUp, item]));
    dataReady = true;
    dom.start.disabled = false;
    setStatus("填写公历起卦时间后即可起卦。");
  } catch (error) {
    setStatus(`古籍数据载入失败：${error.message}`, true);
  }
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} 返回 ${response.status}`);
  return response.json();
}

async function startCast(event) {
  event.preventDefault();
  if (!dataReady) return;
  if (!dom.form.checkValidity()) {
    dom.form.reportValidity();
    setStatus("请先填写公历起卦时间。", true);
    return;
  }

  let cast;
  const questionSnapshot = document.querySelector("#question").value.trim();
  try {
    const calendar = parseGregorianDateTime(dom.datetime.value);
    cast = castByLunarTime({
      yearBranch: calendar.yearBranch,
      lunarMonth: calendar.lunar.month,
      lunarDay: calendar.lunar.day,
      hourBranch: calendar.hourBranch,
    });
    cast.calendar = calendar;
    cast.steps[0] = {
      ...cast.steps[0],
      title: "公历换算并定上卦",
      detail: `${calendar.gregorianLabel}换得${calendar.lunarLabel}；${cast.steps[0].detail}`,
    };
  } catch (error) {
    setStatus(error.message, true);
    return;
  }

  const primary = hexagramsByBits.get(cast.primaryBits);
  const mutual = hexagramsByBits.get(cast.mutual.bits);
  const changed = hexagramsByBits.get(cast.changed.bits);
  if (!primary || !mutual || !changed) {
    setStatus("本次卦象无法在六十四卦数据中对应。", true);
    return;
  }

  const categoryKey = dom.category.value;
  const category = classics.categories[categoryKey];
  const analysis = buildMeihuaAnalysis(cast, categoryKey);
  const token = ++runToken;
  setBusy(true);
  dom.results.hidden = true;
  dom.animation.hidden = false;
  renderAnimationFrame(cast);
  setStatus("正在按年月日時起例演算。");
  dom.animation.focus({ preventScroll: true });
  dom.animation.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

  const stepNodes = [...dom.steps.children];
  for (let index = 0; index < cast.steps.length; index += 1) {
    if (token !== runToken) return;
    const node = stepNodes[index];
    node.classList.add("is-active");
    node.setAttribute("aria-current", "step");
    dom.progress.textContent = `第 ${index + 1} 步 / ${cast.steps.length}：${cast.steps[index].title}`;
    appendNumberToken(cast.steps[index], index);
    await waitForStep();
    if (token !== runToken) return;
    node.classList.remove("is-active");
    node.classList.add("is-complete");
    node.removeAttribute("aria-current");
  }

  renderResult({ cast, primary, mutual, changed, category, analysis, questionSnapshot });
  dom.progress.textContent = "演算完成";
  dom.results.hidden = false;
  setBusy(false);
  setStatus(`本卦${primary.name}，第${cast.movingLine}爻动，变${changed.name}。`);
  dom.results.focus({ preventScroll: true });
  dom.results.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
}

function renderAnimationFrame(cast) {
  dom.progress.textContent = "准备演算";
  dom.numberStage.replaceChildren();
  dom.steps.replaceChildren(
    ...cast.steps.map((step, index) => {
      const item = document.createElement("li");
      item.className = "meihua-step";
      const number = element("span", String(index + 1), "meihua-step-number");
      const copy = document.createElement("div");
      copy.append(element("h3", step.title), element("p", step.detail));
      copy.append(element("p", sourceText(step.sourceKeys), "source-summary"));
      item.append(number, copy);
      return item;
    }),
  );
}

function appendNumberToken(step, index) {
  const token = document.createElement("div");
  token.className = "meihua-number-token";
  token.append(element("span", String(index + 1)), element("strong", step.title));
  dom.numberStage.append(token);
}

function renderResult({ cast, primary, mutual, changed, category, analysis, questionSnapshot }) {
  renderHexagramSummary(dom.primaryName, dom.primaryDetail, dom.primaryDiagram, primary, cast.upper, cast.lower, cast.movingLine);
  dom.primaryDetail.textContent = `${cast.calendar.lunarLabel}｜上${cast.upper.name}下${cast.lower.name}`;
  renderMutualSummary(cast, mutual);
  renderHexagramSummary(dom.changedName, dom.changedDetail, dom.changedDiagram, changed, cast.changed.upper, cast.changed.lower);
  dom.movingBadge.textContent = `第 ${cast.movingLine} 爻动`;
  renderRelations(cast);

  setClassicPassage("bodyuse", classics.passages.bodyUse);
  setClassicPassage("five-elements", classics.passages.fiveElements);
  setClassicPassage("party-rule", classics.passages.partyRule);
  setClassicPassage("mutual-roles", classics.passages.mutualRoles);
  setClassicPassage("sequence", classics.passages.sequence);
  setClassicPassage("season", classics.passages.season);
  setClassicPassage("season-rule", classics.passages.seasonRule);
  setClassicPassage("innate", classics.passages.innate);
  setClassicPassage("cast", classics.passages.cast);
  setClassicPassage("mutual-rule", classics.passages.mutual);
  setClassicPassage("observation", classics.passages.observation);

  dom.categoryHeading.textContent = category.title;
  dom.categoryOriginal.textContent = category.original;
  dom.categoryExplanation.textContent = `解释：${category.explanation}`;
  dom.categorySource.textContent = category.source;

  dom.question.textContent = questionSnapshot || "未填写";
  renderAnalysis(analysis);
}

function renderHexagramSummary(nameNode, detailNode, diagramNode, hexagram, upper, lower, movingLine = null) {
  nameNode.textContent = `${hexagram.symbol} ${hexagram.name}`;
  detailNode.textContent = `上${upper.name}下${lower.name}`;
  renderDiagram(diagramNode, hexagram.bitsBottomUp, movingLine);
}

function renderMutualSummary(cast, mutual) {
  dom.mutualName.textContent = `上互${cast.mutual.upper.name} · 下互${cast.mutual.lower.name}`;
  dom.mutualDetail.textContent = cast.mutual.source === "changed" ? "本卦纯乾或纯坤，取变卦之互" : "取本卦中间四爻";
  renderDiagram(dom.mutualDiagram, mutual.bitsBottomUp);
}

function renderDiagram(container, bits, movingLine = null) {
  const lines = [...bits].map(Number);
  container.replaceChildren(
    ...lines
      .map((bit, index) => ({ bit, position: index + 1 }))
      .reverse()
      .map(({ bit, position }) => {
        const line = document.createElement("div");
        line.className = `yao-line ${bit === 1 ? "yang" : "yin"}${movingLine === position ? " is-moving" : ""}`;
        if (bit === 1) {
          line.append(document.createElement("i"));
        } else {
          line.append(document.createElement("i"), document.createElement("i"));
        }
        if (movingLine === position) line.append(element("span", "动"));
        return line;
      }),
  );
}

function renderRelations(cast) {
  const cards = [
    {
      label: "体卦",
      value: `${cast.body.position}${cast.body.name}·${cast.body.element}`,
      note: `农历${cast.input.lunarMonth}月，体卦${seasonLabel(cast.seasons.body.state)}`,
      sourceKeys: cast.seasons.body.sourceKeys,
    },
    {
      label: "用卦",
      value: `${cast.use.position}${cast.use.name}·${cast.use.element}`,
      note: `${cast.relations.use.label}；用卦${seasonLabel(cast.seasons.use.state)}`,
      sourceKeys: [...cast.relations.use.sourceKeys, ...cast.seasons.use.sourceKeys],
    },
    {
      label: `体互·${cast.bodyMutual.position}`,
      value: `${cast.bodyMutual.name}·${cast.bodyMutual.element}`,
      note: `${cast.relations.bodyMutualToBody.label}；体互${seasonLabel(cast.seasons.bodyMutual.state)}`,
      sourceKeys: [...cast.relations.bodyMutualToBody.sourceKeys, ...cast.seasons.bodyMutual.sourceKeys],
    },
    {
      label: `用互·${cast.useMutual.position}`,
      value: `${cast.useMutual.name}·${cast.useMutual.element}`,
      note: `${cast.relations.useMutualToBody.label}；${cast.relations.useMutualToUse.label}；用互${seasonLabel(cast.seasons.useMutual.state)}`,
      sourceKeys: [
        ...cast.relations.useMutualToBody.sourceKeys,
        ...cast.relations.useMutualToUse.sourceKeys,
        ...cast.seasons.useMutual.sourceKeys,
      ],
    },
    {
      label: "变卦",
      value: `${cast.changed.trigram.name}·${cast.changed.trigram.element}`,
      note: `${cast.relations.changed.label}；变卦${seasonLabel(cast.seasons.changed.state)}`,
      sourceKeys: [...cast.relations.changed.sourceKeys, ...cast.seasons.changed.sourceKeys],
    },
  ];

  dom.relations.replaceChildren(
    ...cards.map(({ label, value, note, sourceKeys }) => {
      const card = document.createElement("article");
      card.className = "relation-card";
      card.append(
        element("p", label, "card-label"),
        element("h3", value),
        element("p", note, "relation-note"),
        element("p", sourceText(sourceKeys), "source-summary"),
      );
      return card;
    }),
  );
}

function seasonLabel(state) {
  return state === "平" ? "未列为旺或衰" : state;
}

function sourceText(sourceKeys) {
  return [...new Set(sourceKeys)].map((key) => classics.passages[key].source).join("；");
}

function setClassicPassage(prefix, passage) {
  document.querySelector(`#meihua-${prefix}-title`).textContent = passage.title;
  document.querySelector(`#meihua-${prefix}-original`).textContent = passage.original;
  document.querySelector(`#meihua-${prefix}-explanation`).textContent = `解释：${passage.explanation}`;
  document.querySelector(`#meihua-${prefix}-source`).textContent = passage.source;
}

function renderAnalysis(analysis) {
  const fragment = document.createDocumentFragment();
  fragment.append(
    analysisBlock("当下", analysis.current),
    analysisBlock("中间", analysis.middle.join("；")),
    analysisBlock("末后", `${analysis.ending} ${analysis.sequence}`),
    analysisBlock("合看", analysis.balance),
  );

  const conclusion = document.createElement("section");
  conclusion.className = "summary-direct-conclusion";
  conclusion.append(element("p", analysis.directConclusion));
  fragment.append(conclusion);
  dom.analysis.replaceChildren(fragment);
}

function analysisBlock(title, text) {
  const block = document.createElement("section");
  block.className = "summary-block";
  block.append(element("h3", title), element("p", text));
  return block;
}

function cancelRun() {
  runToken += 1;
  setBusy(false);
  resetRunView();
  if (dataReady) setStatus("填写公历起卦时间后即可起卦。");
}

function resetRunView() {
  dom.animation.hidden = true;
  dom.results.hidden = true;
  dom.progress.textContent = "准备演算";
  dom.numberStage.replaceChildren();
  dom.steps.replaceChildren();
}

function setBusy(busy) {
  dom.start.disabled = busy || !dataReady;
  for (const control of [dom.category, dom.datetime, dom.speed]) {
    control.disabled = busy;
  }
}

function setStatus(message, error = false) {
  dom.status.textContent = message;
  dom.status.classList.toggle("is-error", error);
}

function waitForStep() {
  if (reducedMotion()) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, Number(dom.speed.value)));
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function element(tagName, text, className = "") {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}
