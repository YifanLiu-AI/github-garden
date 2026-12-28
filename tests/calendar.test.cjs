"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../calendar/core.js");
const preview = require("../calendar/preview.cjs");
const {snapshot, render} = require("../tools/calendar.cjs");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const practice = C.parse(read("examples/practice.txt"));
const html = read("examples/Calendar.html");
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const data = JSON.parse(scripts[0][2]);
const archived = C.parse(data.input);
const parseRows = (...files) => C.parse([C.header, ...files].join("\n"));

test("archive describes synthetic filenames, including the earliest tied peak", () => {
  assert.equal(data.origin, "archive");
  assert.deepEqual(C.summary(archived), {
    synthetic: true, dates: 414, records: 1489, base: 414, extras: 1075,
    duplicates: 0, issues: 0, blank: 0, longest: 414,
    from: "2025-10-08", to: "2026-11-25",
    peak: {date: "2025-11-04", count: 12},
  });
  assert.equal(archived.filter(d => d.count === 12).length, 6);
});

test("a selected day can be reconciled with exact paths", () => {
  const first = archived[0];
  assert.deepEqual(first.files, [
    "days/2025-10-08.json",
    "entries/2025-10-08/02.json",
    "entries/2025-10-08/03.json",
  ]);
  assert.equal(first.count, 3);
  assert.equal(C.level(first.count), 2);
});

test("practice distinguishes a blank day, missing number, orphan, and duplicate", () => {
  const issues = C.select(practice, "2032-02-26", "2032-03-05", "review");
  assert.deepEqual(issues.map(d => d.date), ["2032-02-29", "2032-03-01", "2032-03-02", "2032-03-03"]);
  assert.equal(issues[0].count, 0);
  assert.deepEqual(issues[1].gaps, ["02"]);
  assert.equal(issues[1].count, 2);
  assert.equal(issues[2].base, 0);
  assert.equal(issues[2].count, 1);
  assert.equal(issues[3].duplicates, 1);
  assert.equal(issues[3].count, 1);
  assert.equal(C.summary(practice).records, 13);
  assert.equal(C.summary(practice).longest, 5);
});

test("irregular and duplicate lines are sorted and deduplicated", () => {
  const rows = C.parse("\uFEFF" + C.header + "\r\nentries/2032-03-01/03.json\r\n" +
    "days/2032-03-01.json\r\nentries/2032-03-01/03.json\r\ndays/2032-02-29.json\r\n");
  assert.equal(rows[0].date, "2032-02-29");
  assert.equal(rows[1].files[0], "days/2032-03-01.json");
  assert.equal(rows[1].duplicates, 1);
  assert.equal(C.summary(rows).records, 3);
});

test("an inclusive date range and file filter never stitch across an excluded date", () => {
  const selected = C.select(practice, "2032-02-27", "2032-03-02", "recorded");
  assert.equal(selected.length, 4);
  const stats = C.summary(selected);
  assert.equal(stats.longest, 2);
  assert.equal(stats.from, "2032-02-27");
  assert.equal(stats.to, "2032-02-28");
  const dense = C.select(archived, "2025-10-08", "2026-11-25", "dense");
  assert.equal(dense.length, 33);
  assert.ok(dense.every(d => d.count >= 8));
});

test("blank and empty selections have no peak or streak", () => {
  const blank = C.select(practice, "2032-02-26", "2032-03-05", "empty");
  assert.equal(blank.length, 1);
  for (const rows of [blank, C.select(practice, "2032-02-26", "2032-03-05", "dense")]) {
    const stats = C.summary(rows);
    assert.equal(stats.records, 0);
    assert.equal(stats.peak, null);
    assert.equal(stats.from, null);
    assert.equal(stats.longest, 0);
  }
});

test("UTC day arithmetic spans leap days, year boundaries, and daylight saving changes", () => {
  assert.equal(C.weekday(C.ordinal("2026-01-05")), 0);
  assert.equal(C.weekday(C.ordinal("2026-01-04")), 6);
  assert.equal(C.dateOf(C.ordinal("2032-02-28") + 1), "2032-02-29");
  assert.equal(C.dateOf(C.ordinal("2025-12-31") + 1), "2026-01-01");
  assert.equal(C.summary(parseRows("days/2026-03-08.json", "days/2026-03-09.json")).longest, 2);
});

test("only declared synthetic lists with valid calendar dates and paths are accepted", () => {
  assert.throws(() => C.parse("days/2032-03-01.json"), /synthetic/);
  assert.throws(() => C.parse(C.header), /没有/);
  for (const invalid of [
    "days/2026-02-29.json", "days/0000-01-02.json", "days/2025-13-01.json",
    "../days/2025-11-01.json", "entries/2026-01-01/01.json",
    "entries/2026-01-01/2.json", "days/2026-01-01.json</script>",
  ]) assert.throws(() => parseRows(invalid), /第 2 行/);
  assert.throws(() => parseRows("days/2000-01-01.json", "days/2030-01-01.json"), /跨度/);
  assert.throws(() => C.parse("x".repeat(C.limits.bytes + 1)), /2 MiB/);
  assert.throws(() => C.select(practice, "2032-03-05", "2032-03-01"), /日期/);
  assert.throws(() => C.select(practice, "2032-03-01", "2032-03-05", "other"), /筛选/);
});

test("CSV lists only filtered days, labels every row and preserves diagnostics", () => {
  const rows = C.select(practice, "2032-02-29", "2032-03-03", "review");
  const csv = C.csv(rows).trim().split("\r\n");
  assert.equal(csv.length, 5);
  assert.ok(csv.slice(1).every(line => line.startsWith("true,")));
  assert.equal(csv[1], "true,2032-02-29,0,0,0,0,,true");
  assert.equal(csv[2], "true,2032-03-01,2,1,1,0,02,true");
  assert.equal(csv[4], "true,2032-03-03,1,1,0,1,,true");
});

test("directory scan uses ordinary record paths only and never opens their content", t => {
  const base = path.resolve("sample");
  const file = name => ({name, isFile: () => true});
  const dir = name => ({name, isDirectory: () => true});
  const folders = new Map([
    [path.join(base, "days"), [file("2032-01-01.json"), file(".DS_Store"), {isFile: () => false}]],
    [path.join(base, "entries"), [dir("2032-01-01"), {isDirectory: () => false}]],
    [path.join(base, "entries", "2032-01-01"), [file("02.json")]],
  ]);
  t.mock.method(fs, "lstatSync", dirName => ({isDirectory: () => folders.has(dirName)}));
  t.mock.method(fs, "readdirSync", dirName => folders.get(dirName));
  t.mock.method(fs, "readFileSync", () => assert.fail("record file was opened"));
  assert.equal(snapshot(base), C.header + "\ndays/2032-01-01.json\nentries/2032-01-01/02.json\n");
});

test("the self-contained viewer and diagram rebuild exactly from the embedded snapshot", () => {
  assert.equal(scripts.length, 2);
  assert.equal(data.practice, read("examples/practice.txt"));
  assert.equal(html, render(data.input));
  assert.equal(preview(archived), read("docs/calendar.svg"));
  assert.doesNotMatch(html, /<(?:link|script|iframe|img)[^>]*(?:src|href)=/i);
  assert.doesNotMatch(scripts[1][2], /innerHTML|fetch\(|XMLHttpRequest|WebSocket/);
  assert.match(html, /default-src 'none'/);
  new vm.Script(scripts[1][2]);
});

test("custom pages keep a distinct origin and retain the practice example", () => {
  const custom = render(read("examples/practice.txt"), "custom");
  assert.match(custom, /"origin":"custom"/);
  assert.doesNotMatch(custom, /days\/2025-10-08\.json/);
  assert.throws(() => render(C.header + "\n<script>"), /第 2 行/);
});

test("offline interface preserves the embedded paths and the README's monthly counts", () => {
  assert.equal(render(data.input), html);
  assert.equal(data.practice, read("examples/practice.txt"));
  assert.doesNotMatch(html, /<svg\b|<canvas\b|box-shadow:\s*inset/i);
  assert.match(html, /prefers-color-scheme:\s*dark/);
  const readme = read("README.md");
  const months = [...new Set(archived.map(row => row.date.slice(0, 7)))].slice(0, 3);
  assert.equal(months.length, 3);
  for (const month of months) {
    const stats = C.summary(archived.filter(row => row.date.startsWith(month)));
    assert.ok(readme.includes(["", month, stats.base, stats.extras, stats.records, ""].join(" | ").trim()));
  }
  new vm.Script(scripts[1][2]);
});

test("calendar keyboard navigation and reset work on the offline practice list", () => {
  const nodes = new Map();
  function make() {
    return {
      value: "", dataset: {}, style:{}, children: [], classList: {add() {}},
      setAttribute(name, value) { this[name] = value; },
      removeAttribute(name) { delete this[name]; },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = items; },
      focus() { this.focused = true; },
      scrollIntoView() {},
    };
  }
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, make());
    return nodes.get(id);
  };
  get("data").textContent = JSON.stringify({ ...data, input: data.practice });
  const document = {getElementById: get, createElement: make, createDocumentFragment: make};
  vm.runInNewContext(scripts[1][2], {document, TextEncoder, window:{matchMedia: () => ({matches:false})}});
  get("practice").onclick();
  const first = get("date").textContent;
  const months = get("months").children[0].children;
  const buttons = months.flatMap(m => m.children[2].children).filter(el => el.onkeydown);
  assert.equal(buttons.filter(el => el.tabIndex === 0).length, 1);
  const selected = buttons.find(el => el.tabIndex === 0);
  selected.onkeydown({key:"ArrowRight", preventDefault() {}});
  assert.notEqual(get("date").textContent, first);
  assert.equal(selected["aria-pressed"], "false");
  assert.ok(buttons.some(el => el.tabIndex === 0 && el.focused));
  get("start").value = "";
  get("start").onchange();
  assert.equal(get("start")["aria-invalid"], "true");
  assert.equal(get("csv").disabled, true);
  get("reset").onclick();
  assert.equal(get("error").hidden, true);
  get("filter").value = "dense";
  get("filter").onchange();
  assert.equal(get("empty").hidden, false);
  get("showAll").onclick();
  assert.equal(get("empty").hidden, true);
  assert.ok(get("filter").focused);
});
