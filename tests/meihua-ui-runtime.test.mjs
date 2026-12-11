import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

class FakeClassList {
  constructor(owner) {
    this.owner = owner;
    this.values = new Set();
  }

  setFromString(value) {
    this.values = new Set(String(value).split(/\s+/u).filter(Boolean));
  }

  add(...tokens) {
    for (const token of tokens) this.values.add(token);
  }

  remove(...tokens) {
    for (const token of tokens) this.values.delete(token);
  }

  contains(token) {
    return this.values.has(token);
  }

  toggle(token, force) {
    const enabled = force === undefined ? !this.contains(token) : Boolean(force);
    if (enabled) this.add(token);
    else this.remove(token);
    return enabled;
  }

  toString() {
    return [...this.values].join(" ");
  }
}

class FakeElement {
  constructor(tagName, ownerDocument, fragment = false) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.isFragment = fragment;
    this.children = [];
    this.attributes = new Map();
    this.classList = new FakeClassList(this);
    this.dataset = {};
    this.listeners = new Map();
    this.textContent = "";
    this.value = "";
    this.hidden = false;
    this.disabled = false;
    this.focusCount = 0;
    this.scrollCount = 0;
    this.valid = true;
  }

  get className() {
    return this.classList.toString();
  }

  set className(value) {
    this.classList.setFromString(value);
  }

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

  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  emit(type, event = { type }) {
    return (this.listeners.get(type) ?? []).map((listener) => listener(event));
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  focus() {
    this.focusCount += 1;
    this.ownerDocument.activeElement = this;
  }

  scrollIntoView() {
    this.scrollCount += 1;
  }

  checkValidity() {
    return this.valid;
  }

  reportValidity() {
    this.reportedValidity = true;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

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
  if (selector.startsWith(".")) {
    return selector
      .slice(1)
      .split(".")
      .every((name) => node.classList.contains(name));
  }
  const nameMatch = selector.match(/^\[name="(.+)"\]$/u);
  if (nameMatch) return node.name === nameMatch[1];
  return node.tagName === selector.toUpperCase();
}

class FakeDocument {
  constructor() {
    this.byId = new Map();
    this.listeners = new Map();
    this.activeElement = null;
  }

  querySelector(selector) {
    if (!selector.startsWith("#")) return null;
    const id = selector.slice(1);
    if (!this.byId.has(id)) {
      const tag = id.endsWith("-form") ? "form" : id.includes("-start") || id.includes("-close") ? "button" : "div";
      const node = new FakeElement(tag, this);
      node.id = id;
      this.byId.set(id, node);
    }
    return this.byId.get(id);
  }

  createElement(tagName) {
    return new FakeElement(tagName, this);
  }

  createDocumentFragment() {
    return new FakeElement("fragment", this, true);
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatchEvent(event) {
    for (const listener of this.listeners.get(event.type) ?? []) listener(event);
    return true;
  }
}

class FakeCustomEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.detail = options.detail;
  }
}

function createWindow() {
  const listeners = new Map();
  return {
    location: { hash: "", pathname: "/", search: "" },
    setTimeout,
    matchMedia: () => ({ matches: false }),
    addEventListener(type, listener) {
      const entries = listeners.get(type) ?? [];
      entries.push(listener);
      listeners.set(type, entries);
    },
  };
}

function installBrowserGlobals(document, window, fetchImpl = globalThis.fetch) {
  const previous = {
    document: globalThis.document,
    window: globalThis.window,
    history: globalThis.history,
    CustomEvent: globalThis.CustomEvent,
    fetch: globalThis.fetch,
  };
  globalThis.document = document;
  globalThis.window = window;
  globalThis.CustomEvent = FakeCustomEvent;
  globalThis.fetch = fetchImpl;
  globalThis.history = {
    replaceState(_state, _title, url) {
      window.location.hash = String(url).startsWith("#") ? String(url) : "";
    },
  };
  return () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  };
}

function delay(milliseconds = 0) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitUntil(predicate) {
  for (let index = 0; index < 100; index += 1) {
    if (predicate()) return;
    await delay();
  }
  throw new Error("等待界面状态超时");
}

test("梅花界面实际执行问题快照、取消、焦点和逐步播报", async () => {
  const [meihuaRaw, zhouyiRaw, html] = await Promise.all([
    readFile(new URL("../app/data/meihua.json", import.meta.url), "utf8"),
    readFile(new URL("../app/data/zhouyi.json", import.meta.url), "utf8"),
    readFile(new URL("../app/index.html", import.meta.url), "utf8"),
  ]);
  const data = {
    "./data/meihua.json": JSON.parse(meihuaRaw),
    "./data/zhouyi.json": JSON.parse(zhouyiRaw),
  };
  const document = new FakeDocument();
  const window = createWindow();
  const restore = installBrowserGlobals(document, window, async (path) => ({
    ok: path in data,
    status: path in data ? 200 : 404,
    async json() {
      return data[path];
    },
  }));

  try {
    await import(new URL(`../app/meihua-ui.js?runtime=${Date.now()}`, import.meta.url));
    const start = document.querySelector("#meihua-start");
    await waitUntil(() => start.disabled === false);

    const form = document.querySelector("#meihua-form");
    const submit = form.listeners.get("submit")[0];
    const preventDefault = () => {};
    document.querySelector("#meihua-category").value = "general";
    document.querySelector("#meihua-datetime").value = "2025-01-16T15:30";
    document.querySelector("#meihua-speed").value = "25";
    document.querySelector("#question").value = "取消前的问题";

    const cancelledRun = submit({ preventDefault });
    const firstStep = document.querySelector("#meihua-steps").children[0];
    assert.equal(firstStep.getAttribute("aria-current"), "step");
    assert.match(document.querySelector("#meihua-progress").textContent, /^第 1 步 \/ 7/u);
    assert.equal(document.activeElement, document.querySelector("#meihua-animation"));
    document.dispatchEvent(new FakeCustomEvent("meihua:cancel"));
    await cancelledRun;
    await delay(40);
    assert.equal(document.querySelector("#meihua-animation").hidden, true);
    assert.equal(document.querySelector("#meihua-results").hidden, true);
    assert.equal(document.querySelector("#meihua-steps").children.length, 0);
    assert.equal(document.querySelector("#meihua-progress").textContent, "准备演算");
    for (const id of ["#meihua-category", "#meihua-datetime", "#meihua-speed"]) {
      assert.equal(document.querySelector(id).disabled, false, `${id}取消后仍被禁用`);
    }

    document.querySelector("#meihua-speed").value = "1";
    document.querySelector("#question").value = "起卦时的问题";
    const completedRun = submit({ preventDefault });
    document.querySelector("#question").value = "动画中改写的问题";
    await completedRun;
    assert.equal(document.querySelector("#meihua-question").textContent, "起卦时的问题");
    assert.equal(document.querySelector("#meihua-results").hidden, false);
    assert.equal(document.activeElement, document.querySelector("#meihua-results"));
    assert.equal(document.querySelector("#meihua-progress").textContent, "演算完成");
    const steps = document.querySelector("#meihua-steps").children;
    assert.equal(steps.length, 7);
    assert.ok(steps.every((step) => step.classList.contains("is-complete")));
    assert.ok(steps.every((step) => step.getAttribute("aria-current") === null));
    const analysisParagraphs = document.querySelector("#meihua-analysis").querySelectorAll("p");
    assert.match(analysisParagraphs.at(-1).textContent, /^直白地说：眼下，/u);

    assert.match(html, /id="meihua-progress"[^>]*role="status"[^>]*aria-live="polite"[^>]*aria-atomic="true"/u);
    assert.match(html, /id="meihua-animation"[^>]*tabindex="-1"/u);
    assert.match(html, /id="meihua-results"[^>]*tabindex="-1"/u);
  } finally {
    restore();
  }
});

test("收起梅花入口后焦点回到原玩法按钮", async () => {
  const document = new FakeDocument();
  const window = createWindow();
  for (const id of ["#method-workspace", "#dayan-workspace", "#meihua-workspace"]) {
    document.querySelector(id).append(document.createElement("h2"));
  }
  const restore = installBrowserGlobals(document, window);

  try {
    await import(new URL(`../app/hub.js?runtime=${Date.now()}`, import.meta.url));
    const buttons = document.querySelector("#method-groups").querySelectorAll(".method-button");
    const meihuaButton = buttons.find((button) => button.dataset.methodId === "meihua");
    assert.ok(meihuaButton, "找不到梅花易数入口按钮");
    meihuaButton.emit("click")[0];
    assert.equal(document.querySelector("#meihua-workspace").hidden, false);
    assert.equal(meihuaButton.getAttribute("aria-pressed"), "true");

    document.querySelector("#meihua-workspace-close").emit("click")[0];
    assert.equal(document.querySelector("#meihua-workspace").hidden, true);
    assert.equal(meihuaButton.getAttribute("aria-pressed"), "false");
    assert.equal(document.activeElement, meihuaButton);
  } finally {
    restore();
  }
});
