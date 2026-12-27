"use strict";
// Local, read-only reports. No history or file bodies are used for the calendar.
const fs = require("node:fs");
const path = require("node:path");
const calendar = require("../calendar/core.js");
const preview = require("../calendar/preview.cjs");
const root = path.resolve(__dirname, "..");
const asset = file => fs.readFileSync(path.join(root, file), "utf8");

function snapshot(directory = root) {
  const paths = [];
  function entries(subdir) {
    const folder = path.join(directory, subdir);
    const stat = fs.lstatSync(folder, {throwIfNoEntry: false});
    if (!stat) return [];
    if (!stat.isDirectory()) throw new Error(subdir + " 应为普通目录。");
    return fs.readdirSync(folder, {withFileTypes: true});
  }
  function listJson(dir) {
    for (const entry of entries(dir)) {
      if (entry.isFile() && entry.name.endsWith(".json")) paths.push(dir + "/" + entry.name);
    }
  }
  listJson("days");
  for (const entry of entries("entries")) {
    if (entry.isDirectory()) listJson("entries/" + entry.name);
  }
  return [calendar.header, ...paths.sort(), ""].join("\n");
}

function render(input, origin = "archive") {
  const practice = asset("examples/practice.txt");
  calendar.parse(input);
  calendar.parse(practice);
  const data = JSON.stringify({origin, input, practice}).replace(/</g, "\\u003c");
  let html = asset("calendar/page.html");
  for (const name of ["style.css", "core.js", "app.js"]) {
    html = html.replace("{{" + name + "}}", () => asset("calendar/" + name));
  }
  return html.replace("{{data}}", () => data);
}

function run(args) {
  const options = args.filter(x => x !== "--stdin");
  if (options.length > 1 || !["--summary", "--html", "--list", "--preview", "--help"].includes(options[0] || "--summary")) {
    throw new Error("请用 --help 查看可用命令。");
  }
  if (options[0] === "--help") {
    return [
      "node tools/calendar.cjs [--summary | --list | --html | --preview] [--stdin]",
      "按 days/ 和 entries/ 的合成路径统计。加 --stdin 可改从标准输入读取带合成声明的清单。",
      "结果写到标准输出。工具不读取记录正文，也不改动原有文件。",
      "",
    ].join("\n");
  }
  const custom = args.includes("--stdin");
  const input = custom ? fs.readFileSync(0, "utf8") : snapshot();
  const days = calendar.parse(input);
  if (options[0] === "--list") return input;
  if (options[0] === "--html") return render(input, custom ? "custom" : "archive");
  if (options[0] === "--preview") return preview(days);
  return JSON.stringify({
    start: days[0].date, end: days.at(-1).date, ...calendar.summary(days),
  }, null, 2) + "\n";
}

if (require.main === module) {
  try {
    process.stdout.write(run(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = {snapshot, render, run};
