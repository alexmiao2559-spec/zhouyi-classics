import assert from "node:assert/strict";
import test from "node:test";

class FakeClassList {
  constructor() { this.values = new Set(); }
  setFromString(value) { this.values = new Set(String(value).split(/\s+/u).filter(Boolean)); }
  add(...tokens) { tokens.forEach((token) => this.values.add(token)); }
  remove(...tokens) { tokens.forEach((token) => this.values.delete(token)); }
  contains(token) { return this.values.has(token); }
  toggle(token, force) {
    const enabled = force === undefined ? !this.contains(token) : Boolean(force);
    if (enabled) this.add(token); else this.remove(token);
    return enabled;
  }
  toString() { return [...this.values].join(" "); }
}

class FakeElement {
  constructor(tagName, ownerDocument, fragment = false) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.isFragment = fragment;
    this.children = [];
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.dataset = {};
    this.listeners = new Map();
    this.textContent = "";
    this.value = "";
    this.hidden = false;
    this.disabled = false;
    this.files = [];
    this.focusCount = 0;
    this.scrollCount = 0;
    this.offsetWidth = 10;
  }
  get className() { return this.classList.toString(); }
  set className(value) { this.classList.setFromString(value); }
  append(...nodes) {
    for (const node of nodes) {
      if (node?.isFragment) {
        this.append(...node.children);
        node.children = [];
      } else if (node) {
        node.parentNode = this;
        this.children.push(node);
      }
    }
  }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  emit(type, event = { type }) { return (this.listeners.get(type) ?? []).map((listener) => listener(event)); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  focus() { this.focusCount += 1; this.ownerDocument.activeElement = this; }
  scrollIntoView() { this.scrollCount += 1; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  querySelectorAll(selector) {
    const selectors = selector.split(",").map((item) => item.trim());
    const found = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (selectors.some((item) => matchesSelector(child, item))) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
}

function matchesSelector(node, selector) {
  if (selector.startsWith(".")) return selector.slice(1).split(".").every((name) => node.classList.contains(name));
  const nameMatch = selector.match(/^\[name="(.+)"\]$/u);
  if (nameMatch) return node.name === nameMatch[1];
  return node.tagName === selector.toUpperCase();
}

class FakeDocument {
  constructor() { this.byId = new Map(); this.listeners = new Map(); this.activeElement = null; }
  querySelector(selector) {
    if (!selector.startsWith("#")) return null;
    const id = selector.slice(1);
    if (!this.byId.has(id)) {
      const tag = id.endsWith("-form") ? "form" : id.includes("-start") || id.includes("-close") ? "button" : id.includes("speed") ? "select" : "div";
      const node = new FakeElement(tag, this);
      node.id = id;
      if (id === "method-workspace-speed") node.value = "1";
      this.byId.set(id, node);
    }
    return this.byId.get(id);
  }
  createElement(tagName) { return new FakeElement(tagName, this); }
  createTextNode(text) { const node = new FakeElement("#text", this); node.textContent = String(text); return node; }
  createDocumentFragment() { return new FakeElement("fragment", this, true); }
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }
  dispatchEvent(event) { for (const listener of this.listeners.get(event.type) ?? []) listener(event); return true; }
}

class FakeCustomEvent {
  constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
}

function installGlobals() {
  const document = new FakeDocument();
  const window = {
    location: { hash: "", pathname: "/", search: "" },
    setTimeout,
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
  };
  const previous = { document: globalThis.document, window: globalThis.window, history: globalThis.history, CustomEvent: globalThis.CustomEvent };
  globalThis.document = document;
  globalThis.window = window;
  globalThis.CustomEvent = FakeCustomEvent;
  globalThis.history = { replaceState(_state, _title, url) { window.location.hash = String(url).startsWith("#") ? String(url) : ""; } };
  return {
    document,
    restore() {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
      }
    },
  };
}

function delay(milliseconds) { return new Promise((resolve) => setTimeout(resolve, milliseconds)); }

const GENERIC_SAMPLE_INPUTS = {
  "najia-liuyao": { "input-mode": "逐爻录入", lines: "7 8 9 6 7 8", "cast-time": "2026-08-25T12:00" },
  xiaoliuren: { "cast-time": "2026-09-23T12:00" },
  jiaobei: { mode: "录入实物结果", result: "一俯一仰" },
  lingqian: { mode: "录入现实签号", number: "1" },
  ziping: { "birth-date": "1990-05-17", "birth-time": "10:30", "birth-place": "北京", timezone: "UTC+8", "solar-time": "使用标准时", sex: "男" },
  ziwei: { "birth-date": "1990-05-17", "birth-time": "10:30" },
  qizheng: { "birth-date": "1990-05-17", "birth-time": "10:30", "birth-place": "116.4,39.9" },
  yanqin: { "birth-date": "1990-05-17", "birth-time": "10:30" },
  qimen: { "cast-time": "2026-08-25T10:30" },
  daliuren: { "cast-time": "2026-08-25T10:30" },
  taiyi: { year: "2026" },
  taixuan: { mode: "录入六次余数", remainders: "7 8 9 7 8 9" },
  qianxu: { mode: "录入分策结果", record: "1 2 6" },
  lingqi: { mode: "录入实物结果", upper: "1", middle: "2", lower: "3" },
  zhancha: { preparation: "已完成礼敬、发愿、供养、称名千遍和祈请", "wheel-group": "第一组十轮：十善十恶", mode: "录入实物轮相", "wheel-record": "善 恶 空 善 恶 空 善 恶 空 善" },
  xieji: { "date-start": "2026-08-25", "date-end": "2026-08-27" },
  zhaijing: { facing: "坐北向南" },
  bazhai: { facing: "坐北向南", door: "南" },
  physiognomy: { mode: "面相", features: "额广 眉长 目正" },
  character: { character: "日", context: "问工作进展" },
  dream: { dream: "梦见乘船过江", date: "2026-08-25" },
  landform: { features: "前有水，后有山，左右有护砂" },
  omens: { phenomenon: "夜见月晕", datetime: "2026-08-25T22:00", place: "北京" },
  "huangji-history": { year: "2026", level: "世" },
};

function fillMethodFields(fields, inputs, methodId) {
  for (const [name, value] of Object.entries(inputs)) {
    const control = fields.querySelector(`[name="${name}"]`);
    assert.ok(control, `${methodId} 缺少表单字段 ${name}`);
    assert.equal(control.disabled, false, `${methodId} 的字段 ${name} 未按条件启用`);
    control.value = value;
    if (control.tagName === "SELECT") control.emit("change", { type: "change", target: control });
  }
}

function visibleText(node) {
  return [node.textContent, ...node.children.map(visibleText)].join("").trim();
}

test("通用玩法从首页启动后依次显示过程、结果、古文解释和解析", async () => {
  const browser = installGlobals();
  try {
    await import(`../app/hub.js?runtime=${Date.now()}`);
    const buttons = browser.document.querySelector("#method-groups").querySelectorAll(".method-button");
    const target = buttons.find((button) => button.dataset.methodId === "xiaoliuren");
    assert.ok(target);
    target.emit("click");

    const fields = browser.document.querySelector("#method-workspace-fields");
    fields.querySelector('[name="cast-time"]').value = "2026-09-23T12:00";
    browser.document.querySelector("#question").value = "这件事能否按期完成";

    const run = browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} })[0];
    browser.document.querySelector("#question").value = "动画开始后改写的问题";
    await run;

    assert.equal(browser.document.querySelector("#method-animation").hidden, false);
    assert.equal(browser.document.querySelector("#method-results").hidden, false);
    assert.ok(browser.document.querySelector("#method-result-items").children.length >= 4);
    assert.ok(browser.document.querySelector("#method-passages").children.length >= 1);
    assert.ok(browser.document.querySelector("#method-analysis").children.length >= 2);
    assert.equal(browser.document.querySelector("#method-question").textContent, "这件事能否按期完成");
    assert.equal(browser.document.querySelector("#method-analysis").children.at(-1).classList.contains("summary-direct-conclusion"), true);

    fields.querySelector('[name="cast-time"]').value = "";
    browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} });
    assert.equal(browser.document.querySelector("#method-results").hidden, true);
    assert.equal(browser.document.querySelector("#method-animation").hidden, true);
    assert.match(browser.document.querySelector("#method-workspace-status").textContent, /公历日期时间/u);
    assert.equal(browser.document.querySelector("#method-workspace-start").disabled, false);

    target.emit("click");
    assert.equal(browser.document.querySelector("#method-workspace").hidden, true);
    assert.equal(target.getAttribute("aria-expanded"), "false");
  } finally {
    browser.restore();
  }
});

test("二十四个通用玩法都通过首页共享渲染器完成全过程", async () => {
  const browser = installGlobals();
  try {
    await import(`../app/hub.js?all-runtime=${Date.now()}`);
    const buttons = browser.document.querySelector("#method-groups").querySelectorAll(".method-button");
    const genericButtons = buttons.filter((button) => !["zhouyi-dayan", "meihua"].includes(button.dataset.methodId));
    assert.equal(genericButtons.length, 24);
    assert.deepEqual(
      genericButtons.map((button) => button.dataset.methodId).sort(),
      Object.keys(GENERIC_SAMPLE_INPUTS).sort(),
    );

    for (const button of genericButtons) {
      const methodId = button.dataset.methodId;
      button.emit("click");

      const fields = browser.document.querySelector("#method-workspace-fields");
      fillMethodFields(fields, GENERIC_SAMPLE_INPUTS[methodId], methodId);
      const originalQuestion = `${methodId} 的原始问题`;
      browser.document.querySelector("#question").value = originalQuestion;

      const run = browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} })[0];
      assert.ok(run instanceof Promise, `${methodId} 没有启动动画流程`);
      browser.document.querySelector("#question").value = `${methodId} 运行中改写的问题`;
      await run;

      const animation = browser.document.querySelector("#method-animation");
      const steps = browser.document.querySelector("#method-animation-steps").children;
      assert.equal(animation.hidden, false, `${methodId} 没有显示演算过程`);
      assert.equal(browser.document.querySelector("#method-animation-progress").textContent, "演算完成", `${methodId} 的过程没有完成`);
      assert.ok(steps.length >= 3, `${methodId} 的过程步骤不足`);
      assert.equal(steps.every((step) => step.classList.contains("is-complete")), true, `${methodId} 存在未完成步骤`);

      const results = browser.document.querySelector("#method-results");
      assert.equal(results.hidden, false, `${methodId} 没有显示结果`);
      assert.equal(browser.document.querySelector("#method-workspace-status").textContent, "结果已生成。", `${methodId} 没有完成结果状态`);
      assert.equal(browser.document.querySelector("#method-question").textContent, originalQuestion, `${methodId} 的问题快照被运行中输入改写`);

      const cards = browser.document.querySelector("#method-passages").children;
      assert.ok(cards.length >= 1, `${methodId} 缺少古文卡片`);
      for (const card of cards) {
        assert.equal(card.classList.contains("classical-passage-card"), true, `${methodId} 的古文卡片结构错误`);
        const originalIndex = card.children.findIndex((child) => child.classList.contains("classic-text"));
        assert.ok(originalIndex >= 0, `${methodId} 的古文卡片缺少原文`);
        const explanation = card.children[originalIndex + 1];
        const source = card.children[originalIndex + 2];
        assert.equal(explanation?.classList.contains("classic-plain-explanation"), true, `${methodId} 的解释没有紧随古文`);
        assert.ok(visibleText(explanation).replace(/^解释：/u, "").trim(), `${methodId} 的古文解释为空`);
        assert.equal(source?.classList.contains("source-summary"), true, `${methodId} 的出处没有紧随解释`);
        assert.ok(visibleText(source), `${methodId} 的古文出处为空`);
      }

      const analysis = browser.document.querySelector("#method-analysis");
      assert.ok(analysis.children.length >= 2, `${methodId} 缺少解析`);
      assert.equal(analysis.children.at(-1).classList.contains("summary-direct-conclusion"), true, `${methodId} 的解析末项不是直白结论`);
      assert.ok(visibleText(analysis.children.at(-1)), `${methodId} 的直白结论为空`);
    }
  } finally {
    browser.restore();
  }
});

test("占察木轮三组都能从网页表单独立完成，第二组带入第一组十轮记录和选定业相", async () => {
  const browser = installGlobals();
  try {
    await import(`../app/hub.js?zhancha-runtime=${Date.now()}`);
    const buttons = browser.document.querySelector("#method-groups").querySelectorAll(".method-button");
    const target = buttons.find((button) => button.dataset.methodId === "zhancha");
    assert.ok(target);
    target.emit("click");

    const fields = browser.document.querySelector("#method-workspace-fields");
    const preparation = fields.querySelector('[name="preparation"]');
    const group = fields.querySelector('[name="wheel-group"]');
    const mode = fields.querySelector('[name="mode"]');
    const record = fields.querySelector('[name="wheel-record"]');
    const firstGroupRecord = fields.querySelector('[name="first-group-record"]');
    const selectedKarma = fields.querySelector('[name="selected-karma"]');
    assert.ok(preparation && group && mode && record && firstGroupRecord && selectedKarma);

    preparation.value = "已完成礼敬、发愿、供养、称名千遍和祈请";
    group.value = "第一组十轮：十善十恶";
    group.emit("change");
    mode.value = "录入实物轮相";
    mode.emit("change");
    record.value = "恶 空 空 善 空 空 空 空 空 空";
    await browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} })[0];
    assert.match(browser.document.querySelector("#method-results-heading").textContent, /第一组/u);

    group.value = "第二组三轮：身口意业的久近与强弱";
    group.emit("change");
    assert.equal(firstGroupRecord.disabled, false);
    assert.equal(selectedKarma.disabled, false);
    firstGroupRecord.value = "恶 空 空 善 空 空 空 空 空 空";
    selectedKarma.value = "杀生";
    record.value = "恶久强";
    await browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} })[0];
    assert.match(browser.document.querySelector("#method-results-heading").textContent, /第二组.*杀生/u);

    group.value = "第三组六轮：三世果报与所问事项";
    group.emit("change");
    record.value = "1 4 7 10 13 16；2 5 8 11 14 17；3 6 9 12 15 18";
    await browser.document.querySelector("#method-workspace-form").emit("submit", { preventDefault() {} })[0];
    assert.match(browser.document.querySelector("#method-results-heading").textContent, /第三组.*第171相/u);
    assert.equal(browser.document.querySelector("#method-workspace-status").textContent, "结果已生成。");
  } finally {
    browser.restore();
  }
});
