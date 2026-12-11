import { runClassicalMethod } from "./classical-engines.js";
import { getMethodById, METHOD_GROUPS, METHODS } from "./methods.js";

const dom = {
  question: document.querySelector("#question"),
  groups: document.querySelector("#method-groups"),
  methodWorkspace: document.querySelector("#method-workspace"),
  methodGroup: document.querySelector("#method-workspace-group"),
  methodTitle: document.querySelector("#method-workspace-title"),
  methodSummary: document.querySelector("#method-workspace-summary"),
  methodForm: document.querySelector("#method-workspace-form"),
  methodFields: document.querySelector("#method-workspace-fields"),
  methodSource: document.querySelector("#method-workspace-source"),
  methodSpeed: document.querySelector("#method-workspace-speed"),
  methodStart: document.querySelector("#method-workspace-start"),
  methodStatus: document.querySelector("#method-workspace-status"),
  methodAnimation: document.querySelector("#method-animation"),
  methodAnimationHeading: document.querySelector("#method-animation-heading"),
  methodAnimationProgress: document.querySelector("#method-animation-progress"),
  methodAnimationGlyph: document.querySelector("#method-animation-glyph"),
  methodAnimationDetail: document.querySelector("#method-animation-detail"),
  methodAnimationSteps: document.querySelector("#method-animation-steps"),
  methodResults: document.querySelector("#method-results"),
  methodResultsHeading: document.querySelector("#method-results-heading"),
  methodResultSubtitle: document.querySelector("#method-result-subtitle"),
  methodResultItems: document.querySelector("#method-result-items"),
  methodPassages: document.querySelector("#method-passages"),
  methodQuestion: document.querySelector("#method-question"),
  methodAnalysis: document.querySelector("#method-analysis"),
  close: document.querySelector("#method-workspace-close"),
  dayanClose: document.querySelector("#dayan-workspace-close"),
  meihuaClose: document.querySelector("#meihua-workspace-close"),
  dayanWorkspace: document.querySelector("#dayan-workspace"),
  meihuaWorkspace: document.querySelector("#meihua-workspace"),
};

let activeMethod = null;
let runToken = 0;

renderCatalog();
dom.close.addEventListener("click", closeWorkspace);
dom.dayanClose.addEventListener("click", closeWorkspace);
dom.meihuaClose.addEventListener("click", closeWorkspace);
dom.methodForm.addEventListener("submit", startClassicalMethod);
window.addEventListener("hashchange", openFromHash);
openFromHash({ scroll: false });

function renderCatalog() {
  const fragment = document.createDocumentFragment();
  for (const group of METHOD_GROUPS) {
    const section = document.createElement("section");
    section.className = "method-group";
    section.setAttribute("aria-labelledby", `method-group-${group.id}`);
    const heading = document.createElement("h3");
    heading.id = `method-group-${group.id}`;
    heading.textContent = group.name;
    const grid = document.createElement("div");
    grid.className = "method-grid";
    for (const method of METHODS.filter((item) => item.group === group.id)) grid.append(createMethodButton(method));
    section.append(heading, grid);
    fragment.append(section);
  }
  dom.groups.replaceChildren(fragment);
}

function createMethodButton(method) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "method-button is-ready";
  button.dataset.methodId = method.id;
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-controls", workspaceId(method));
  button.addEventListener("click", () => activeMethod?.id === method.id ? closeWorkspace() : selectMethod(method.id));
  const glyph = element("span", method.glyph, "method-glyph");
  glyph.setAttribute("aria-hidden", "true");
  const copy = document.createElement("span");
  copy.className = "method-button-copy";
  copy.append(element("strong", method.name), element("small", method.summary));
  button.append(glyph, copy, element("span", "可使用", "method-status"));
  return button;
}

function selectMethod(id, options = {}) {
  const method = getMethodById(id);
  if (!method) return closeWorkspace();
  cancelClassicalRun();
  activeMethod = method;
  setSelectedButton(id);
  updateHash(id);
  dom.methodWorkspace.hidden = true;
  dom.dayanWorkspace.hidden = true;
  dom.meihuaWorkspace.hidden = true;
  document.dispatchEvent(new CustomEvent("dayan:cancel"));
  document.dispatchEvent(new CustomEvent("meihua:cancel"));

  if (method.workspace === "dayan") {
    dom.dayanWorkspace.hidden = false;
    revealWorkspace(dom.dayanWorkspace, dom.dayanWorkspace.querySelector("h2"), options);
    return;
  }
  if (method.workspace === "meihua") {
    dom.meihuaWorkspace.hidden = false;
    revealWorkspace(dom.meihuaWorkspace, dom.meihuaWorkspace.querySelector("h2"), options);
    return;
  }

  renderMethodWorkspace(method);
  dom.methodWorkspace.hidden = false;
  revealWorkspace(dom.methodWorkspace, dom.methodTitle, options);
}

function renderMethodWorkspace(method) {
  const group = METHOD_GROUPS.find((item) => item.id === method.group);
  dom.methodGroup.textContent = group?.name ?? "";
  dom.methodTitle.textContent = method.name;
  dom.methodSummary.textContent = method.summary;
  dom.methodStart.textContent = startButtonLabel(method.group);
  dom.methodStatus.textContent = "填写后即可开始。";
  dom.methodStatus.classList.remove("is-error");
  dom.methodSource.textContent = `古籍依据：${method.source}`;
  dom.methodAnimation.hidden = true;
  dom.methodResults.hidden = true;
  const renderedFields = method.fields.map((item) => createField(method, item));
  dom.methodFields.replaceChildren(...renderedFields);
  bindConditionalFields(method, renderedFields);
}

function createField(method, definition) {
  const label = document.createElement("label");
  label.className = definition.type === "textarea" || definition.type === "file" ? "field method-field method-field-wide" : "field method-field";
  const id = `${method.id}-${definition.id}`;
  label.htmlFor = id;
  label.append(element("span", definition.label));
  let control;
  if (definition.type === "select") {
    control = document.createElement("select");
    for (const optionText of definition.options ?? []) {
      const option = document.createElement("option");
      option.value = optionText;
      option.textContent = optionText;
      control.append(option);
    }
  } else if (definition.type === "textarea") {
    control = document.createElement("textarea");
    control.rows = 4;
  } else {
    control = document.createElement("input");
    control.type = definition.type;
    if (definition.type === "file") control.accept = "image/*";
    if (definition.type === "number") control.inputMode = "numeric";
  }
  control.id = id;
  control.name = definition.id;
  control.autocomplete = "off";
  if (definition.placeholder) control.placeholder = definition.placeholder;
  label.append(control);
  return label;
}

function bindConditionalFields(method, renderedFields) {
  const update = () => {
    method.fields.forEach((definition, index) => {
      if (!definition.when) return;
      const controller = dom.methodFields.querySelector(`[name="${definition.when.field}"]`);
      const hidden = controller?.value !== definition.when.value;
      renderedFields[index].hidden = hidden;
      const control = renderedFields[index].querySelector("input, select, textarea");
      if (control) control.disabled = hidden;
    });
  };
  for (const select of dom.methodFields.querySelectorAll("select")) select.addEventListener("change", update);
  update();
}

function startClassicalMethod(event) {
  event.preventDefault();
  if (!activeMethod || activeMethod.workspace) return;
  cancelClassicalRun();
  dom.methodAnimation.hidden = true;
  dom.methodResults.hidden = true;
  dom.methodResultItems.replaceChildren();
  dom.methodPassages.replaceChildren();
  dom.methodAnalysis.replaceChildren();
  const token = runToken;
  const inputs = collectInputs();
  const question = dom.question.value.trim() || "未填写";
  let output;
  try {
    output = runClassicalMethod(activeMethod.id, { ...inputs, question: question === "未填写" ? "" : question });
  } catch (error) {
    dom.methodStatus.textContent = error instanceof Error ? error.message : "输入内容无法演算。";
    dom.methodStatus.classList.add("is-error");
    return;
  }
  dom.methodStatus.classList.remove("is-error");
  dom.methodStatus.textContent = "正在演算。";
  dom.methodStart.disabled = true;
  dom.methodResults.hidden = true;
  prepareAnimation(activeMethod, output.stages);
  dom.methodAnimation.hidden = false;
  dom.methodAnimation.focus({ preventScroll: true });
  return animateAndRender(activeMethod, output, question, token);
}

function collectInputs() {
  const values = {};
  for (const control of dom.methodFields.querySelectorAll("input, select, textarea")) {
    if (control.disabled) continue;
    values[control.name] = control.type === "file" ? control.files?.[0]?.name ?? "" : control.value.trim();
  }
  return values;
}

function prepareAnimation(method, stages) {
  dom.methodAnimationHeading.textContent = `${method.name}演算`;
  dom.methodAnimationProgress.textContent = `第 0 步 / ${stages.length}`;
  dom.methodAnimationGlyph.textContent = method.glyph;
  dom.methodAnimationDetail.textContent = "";
  const fragment = document.createDocumentFragment();
  stages.forEach((stage, index) => {
    const item = document.createElement("li");
    item.className = "classical-step";
    item.dataset.step = String(index);
    item.append(element("span", String(index + 1), "classical-step-number"), element("strong", stage.title), element("p", stage.detail));
    fragment.append(item);
  });
  dom.methodAnimationSteps.replaceChildren(fragment);
}

async function animateAndRender(method, output, question, token) {
  const speed = Number(dom.methodSpeed.value) || 460;
  const items = [...dom.methodAnimationSteps.children];
  for (let index = 0; index < output.stages.length; index += 1) {
    if (token !== runToken || activeMethod?.id !== method.id) return;
    items.forEach((item, itemIndex) => {
      item.classList.toggle("is-active", itemIndex === index);
      if (itemIndex < index) item.classList.add("is-complete");
    });
    dom.methodAnimationProgress.textContent = `第 ${index + 1} 步 / ${output.stages.length}`;
    dom.methodAnimationDetail.textContent = output.stages[index].detail;
    restartGlyphAnimation();
    await pause(reducedMotion() ? 0 : speed);
  }
  if (token !== runToken || activeMethod?.id !== method.id) return;
  items.forEach((item) => {
    item.classList.remove("is-active");
    item.classList.add("is-complete");
  });
  dom.methodAnimationProgress.textContent = "演算完成";
  renderClassicalResult(output, question);
  dom.methodResults.hidden = false;
  dom.methodStart.disabled = false;
  dom.methodStatus.textContent = "结果已生成。";
  dom.methodResults.focus({ preventScroll: true });
  dom.methodResults.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
}

function renderClassicalResult(output, question) {
  dom.methodResultsHeading.textContent = output.result.title;
  dom.methodResultSubtitle.textContent = output.result.subtitle;
  dom.methodQuestion.textContent = question;
  const resultFragment = document.createDocumentFragment();
  for (const item of output.result.items) {
    resultFragment.append(element("dt", item.label));
    const value = document.createElement("dd");
    value.append(element("strong", String(item.value)));
    if (item.detail) value.append(element("p", item.detail));
    resultFragment.append(value);
  }
  dom.methodResultItems.replaceChildren(resultFragment);

  const passageFragment = document.createDocumentFragment();
  for (const passage of output.passages) {
    const article = document.createElement("article");
    article.className = "classical-passage-card";
    const explanation = document.createElement("p");
    explanation.className = "classic-plain-explanation";
    explanation.append(element("span", "解释：", "classic-plain-label"), document.createTextNode(passage.explanation));
    article.append(element("h3", passage.title), element("blockquote", passage.original, "classic-text"), explanation, element("p", passage.source, "source-summary"));
    passageFragment.append(article);
  }
  dom.methodPassages.replaceChildren(passageFragment);

  const analysisFragment = document.createDocumentFragment();
  for (const paragraph of output.analysis.paragraphs) {
    const article = document.createElement("article");
    article.className = "summary-block";
    article.append(element("h3", paragraph.title), element("p", paragraph.text));
    analysisFragment.append(article);
  }
  const direct = document.createElement("article");
  direct.className = "summary-direct-conclusion";
  direct.append(element("p", output.analysis.direct));
  analysisFragment.append(direct);
  dom.methodAnalysis.replaceChildren(analysisFragment);
}

function cancelClassicalRun() {
  runToken += 1;
  dom.methodStart.disabled = false;
}

function openFromHash(options = {}) {
  const id = new URLSearchParams(window.location.hash.slice(1)).get("method");
  if (id) selectMethod(id, options);
}

function closeWorkspace() {
  const selectedButton = dom.groups.querySelector(".method-button.is-selected");
  cancelClassicalRun();
  activeMethod = null;
  dom.methodWorkspace.hidden = true;
  dom.dayanWorkspace.hidden = true;
  dom.meihuaWorkspace.hidden = true;
  document.dispatchEvent(new CustomEvent("dayan:cancel"));
  document.dispatchEvent(new CustomEvent("meihua:cancel"));
  setSelectedButton(null);
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  selectedButton?.focus({ preventScroll: true });
}

function setSelectedButton(id) {
  for (const button of dom.groups.querySelectorAll(".method-button")) {
    const selected = button.dataset.methodId === id;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-expanded", String(selected));
    button.setAttribute("aria-pressed", String(selected));
  }
}

function updateHash(id) {
  const hash = `method=${encodeURIComponent(id)}`;
  if (window.location.hash.slice(1) !== hash) history.replaceState(null, "", `#${hash}`);
}

function workspaceId(method) {
  if (method.workspace === "dayan") return "dayan-workspace";
  if (method.workspace === "meihua") return "meihua-workspace";
  return "method-workspace";
}

function revealWorkspace(target, heading, options) {
  if (options.scroll !== false) target.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  if (options.focus !== false) heading?.focus({ preventScroll: true });
}

function startButtonLabel(group) {
  return { question: "开始占问", birth: "开始排盘", chart: "开始起课", implements: "开始操作", place: "开始推演", reference: "开始检索" }[group] ?? "开始";
}

function restartGlyphAnimation() {
  dom.methodAnimationGlyph.classList.remove("is-changing");
  void dom.methodAnimationGlyph.offsetWidth;
  dom.methodAnimationGlyph.classList.add("is-changing");
}

function pause(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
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
