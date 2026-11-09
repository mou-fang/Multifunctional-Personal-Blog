const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { parseFragment } = require("parse5");

function shell() {
  const nav = {
    children: [],
    set innerHTML(html) {
      this.children = parseFragment(html).childNodes.map(node => {
        const attrs = new Map(node.attrs.map(attr => [attr.name, attr.value]));
        return {
          getAttribute: name => attrs.get(name), hasAttribute: name => attrs.has(name),
          setAttribute: (name, value) => attrs.set(name, value), removeAttribute: name => attrs.delete(name)
        };
      });
    },
    querySelectorAll() { return this.children; }
  };
  const attrs = { "data-page": "home" };
  const context = vm.createContext({
    console,
    document: {
      body: { getAttribute: key => attrs[key], setAttribute: (key, value) => { attrs[key] = value; } },
      querySelector: selector => selector === ".site-nav" ? nav : null,
      addEventListener() {},
    },
    window: {
      CLAUDE_ONE_CONFIG: { theme: { storageKey: "theme", values: ["neumorphism", "liquid-glass"], default: "neumorphism" } },
      location: { hash: "" },
      addEventListener() {},
    },
  });
  for (const file of ["page-registry.js", "site-pages.js", "shell.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", file), "utf8"), context);
  }
  return { context, nav, attrs };
}

test("every registered page has exactly one active parent navigation item", () => {
  const { context, nav, attrs } = shell();
  context.window.ClaudeOne.renderNav();
  const originalLinks = nav.children;
  function assertActive(page, route) {
    const active = nav.children.filter(link => link.getAttribute("aria-current") === "page");
    assert.equal(active.length, 1, route);
    assert.equal(active[0].getAttribute("href"), context.window.SitePages.href(page.navSection), route);
    assert.equal(nav.children, originalLinks, "route changes retain the focused navigation link");
  }
  for (const [route, page] of Object.entries(context.window.__CLAUDEONE_PAGES)) {
    assert.ok(["home", "games", "tools", "game-releases"].includes(page.navSection), `${route} needs a valid navSection`);
    for (const suffix of ["", "?seed=123"]) {
      context.window.location.hash = "#/" + route + suffix;
      context.window.ClaudeOne.renderNav();
      assertActive(page, route);
    }
    context.window.location.hash = "";
    context.window.location.pathname = context.window.SitePages.href(route);
    attrs["data-page"] = route;
    context.window.ClaudeOne.renderNav();
    assertActive(page, route);
  }
});

test("game and tool cards agree with route ownership; aliases inherit their page section", () => {
  const { context } = shell();
  const pages = context.window.__CLAUDEONE_PAGES;
  const cards = fs.readFileSync(path.join(__dirname, "../js/tool-cards.js"), "utf8");
  const boundary = cards.indexOf("var TOOL_CARDS");
  const releaseBoundary = cards.indexOf("var RELEASE_CARDS");
  for (const [source, expected] of [[cards.slice(0, boundary), "games"], [cards.slice(boundary, releaseBoundary), "tools"], [cards.slice(releaseBoundary), "game-releases"]]) {
    for (const match of source.matchAll(/page: "([^"]+)"/g)) {
      assert.equal(pages[match[1]]?.navSection, expected, match[1]);
    }
  }
  for (const page of Object.values(pages)) {
    if (page.aliasOf) assert.equal(page.navSection, pages[page.aliasOf].navSection);
    for (const other of Object.values(pages)) {
      if (page.templateId && page.templateId === other.templateId) assert.equal(page.navSection, other.navSection);
    }
  }
  assert.equal(pages.home.navSection, "home");
  assert.equal(pages.playlist.navSection, "tools");
});
