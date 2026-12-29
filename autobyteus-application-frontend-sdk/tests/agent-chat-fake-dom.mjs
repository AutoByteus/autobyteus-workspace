// A minimal DOM for the agent chat panel's controller tests under `node --test` (autobyteus-789 CR-010): only what
// `agent-chat-view.ts` and `agent-chat-styles.ts` touch. `innerHTML` keeps spans (including the spinner and
// unseen dot) and drops SVG icons. Not a general DOM.

class FakeClassList {
  constructor(owner) { this.owner = owner; }
  #names() { return this.owner.className.split(/\s+/).filter(Boolean); }
  #set(names) { this.owner.className = [...new Set(names)].join(' '); }
  add(...names) { this.#set([...this.#names(), ...names]); }
  remove(...names) { this.#set(this.#names().filter((name) => !names.includes(name))); }
  toggle(name, force) {
    const on = force ?? !this.contains(name);
    if (on) this.add(name); else this.remove(name);
    return on;
  }
  contains(name) { return this.#names().includes(name); }
}

export class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parent = null;
    this.className = '';
    this.classList = new FakeClassList(this);
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.value = '';
    this.type = '';
    this.title = '';
    this.placeholder = '';
    this.rows = 0;
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.clientHeight = 0;
    this.text = '';
  }

  get textContent() { return this.text + this.children.map((child) => child.textContent).join(''); }
  set textContent(value) { this.replaceChildren(); this.text = String(value); }
  set innerHTML(markup) {
    this.replaceChildren();
    this.text = '';
    for (const match of String(markup).matchAll(/<span(?:\s+class="([^"]*)")?[^>]*>([^<]*)<\/span>/g)) {
      const span = new FakeElement('span');
      span.className = match[1] ?? '';
      span.text = match[2] ?? '';
      this.append(span);
    }
  }

  append(...nodes) {
    for (const node of nodes) {
      node.remove();
      node.parent = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes) {
    for (const child of this.children) child.parent = null;
    this.children = [];
    this.append(...nodes);
  }
  remove() {
    if (!this.parent) return;
    this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }
  contains(node) {
    for (let current = node; current; current = current.parent) if (current === this) return true;
    return false;
  }
  closest(tag) {
    for (let current = this; current; current = current.parent) if (current.tagName === tag.toUpperCase()) return current;
    return null;
  }

  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  removeAttribute(name) { this.attributes.delete(name); }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
  }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  dispatch(type, init = {}) {
    const event = { type, target: this, preventDefault() {}, ...init };
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }

  focus() {}
  blur() {}
  scrollTo({ top }) { this.scrollTop = top; }

  /** Every descendant, depth first. */
  *descendants() {
    for (const child of this.children) { yield child; yield* child.descendants(); }
  }
  /** `.class` or `tag[attribute]`: the selectors the panel uses. */
  querySelector(selector) {
    const byClass = /^\.([\w-]+)$/.exec(selector);
    const byAttribute = /^(\w+)\[([\w-]+)\]$/.exec(selector);
    for (const node of this.descendants()) {
      if (byClass && node.classList.contains(byClass[1])) return node;
      if (byAttribute && node.tagName === byAttribute[1].toUpperCase() && node.attributes.has(byAttribute[2])) return node;
    }
    return null;
  }
  /** The test's own lookup: the element with this `data-testid`. */
  byTestId(id) {
    for (const node of this.descendants()) if (node.dataset.testid === id) return node;
    return null;
  }
}

/** Installs a fresh fake `document` (wide screen) on `globalThis` and returns it. */
export const installFakeDocument = (browserLanguage) => {
  // Node also reads the machine's locale. Let English regression tests declare their own browser.
  if (browserLanguage) Object.defineProperty(navigator, 'language', { configurable: true, value: browserLanguage });
  const media = { matches: true, addEventListener() {}, removeEventListener() {} };
  const documentElement = new FakeElement('html');
  const head = new FakeElement('head');
  const body = new FakeElement('body');
  documentElement.append(head, body);
  const doc = {
    documentElement,
    head,
    body,
    activeElement: null,
    defaultView: {
      matchMedia: () => media,
      requestAnimationFrame: () => 0,
      // The message box counts its lines from its own padding and line height; the fake has no layout.
      getComputedStyle: () => ({ paddingTop: '10px', paddingBottom: '10px', lineHeight: '21.75px' }),
    },
    createElement: (tag) => new FakeElement(tag),
  };
  globalThis.document = doc;
  return doc;
};

/** The page's or the application's language, changeable during a test. */
export const languageSource = (tag) => {
  const listeners = new Set();
  return {
    current: () => tag,
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    change(next) { tag = next; for (const listener of listeners) listener(next); },
    count: () => listeners.size,
  };
};

/** Include accessible names, hints and hidden controls, not CSS or icons. */
export const panelWords = (root) => [root, ...root.descendants()]
  .flatMap((node) => [node.text, node.getAttribute('aria-label'), node.title, node.placeholder])
  .filter(Boolean).join(' ');
