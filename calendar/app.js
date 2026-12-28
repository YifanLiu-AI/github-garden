(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const C = SyntheticCalendar;
  const data = JSON.parse($("data").textContent);
  const sources = {archive: data.input, practice: data.practice};
  const dayNames = [..."一二三四五六日"];
  const format = n => n.toLocaleString("zh-CN");
  const element = (name, label, style) => {
    const el = document.createElement(name);
    if (label !== undefined) el.textContent = label;
    if (style) el.className = style;
    return el;
  };
  const option = (value, text) => {
    const item = element("option", text);
    item.value = value;
    return item;
  };
  const isNarrow = () => window.matchMedia("(max-width: 779px)").matches;
  const report = message => {
    $("error").hidden = !message;
    $("error").textContent = message;
  };
  let source, days, visible, stats, selected, index;
  const dayButtons = new Map();
  const monthPanels = new Map();
  const legend = ["无文件", "1 条", "2–3 条", "4–5 条", "6–7 条", "8 条及以上"];
  C.palette.forEach((_, i) => {
    const swatch = element("span");
    swatch.dataset.level = i;
    swatch.title = legend[i];
    $("swatches").append(swatch);
  });

  function useSource(key) {
    const next = C.parse(sources[key]);
    days = next;
    source = key;
    selected = null;
    const names = {
      archive: data.origin === "archive" ? "仓库合成路径" : "自定义合成路径",
      practice: "虚构练习",
      local: "本地合成清单",
    };
    $("caption").textContent = names[key] + " · " + days[0].date + " 至 " + days.at(-1).date;
    for (const name of ["archive", "practice", "local"]) {
      $(name).setAttribute("aria-pressed", String(name === key));
    }
    for (const name of ["start", "end"]) {
      $(name).min = days[0].date;
      $(name).max = days.at(-1).date;
    }
    reset();
  }

  function reset() {
    $("start").value = days[0].date;
    $("end").value = days.at(-1).date;
    $("filter").value = "all";
    apply();
  }

  function apply() {
    const start = $("start").value, end = $("end").value;
    try {
      if (!start || !end) throw new Error("起止日期不完整。");
      if (start < days[0].date || end > days.at(-1).date) {
        throw new Error("日期应在当前清单的首尾日期之间。");
      }
      visible = C.select(days, start, end, $("filter").value);
    } catch (error) {
      for (const id of ["start", "end"]) $(id).setAttribute("aria-invalid", "true");
      report(error.message + " 保留上次结果。");
      $("csv").disabled = true;
      return;
    }
    report("");
    for (const id of ["start", "end"]) $(id).removeAttribute("aria-invalid");
    stats = C.summary(visible);
    $("dates").textContent = format(stats.dates) + " 天";
    $("range").textContent = start + " 至 " + end;
    $("count").textContent = format(stats.records);
    $("composition").textContent = format(stats.base) + " 个日文件 + " + format(stats.extras) + " 个条目";
    $("longest").textContent = format(stats.longest) + " 天";
    $("span").textContent = stats.longest ? stats.from + " 至 " + stats.to : "没有相连的记录";
    $("review").textContent = format(stats.issues) + " 天";
    $("reasons").textContent = "空白 " + format(stats.blank) + " 天 · 重复 " + format(stats.duplicates) + " 行";
    $("board").hidden = !visible.length;
    $("empty").hidden = Boolean(visible.length);
    $("csv").disabled = !visible.length;
    if (!visible.length) return;
    const previous = visible.findIndex(d => d.date === selected);
    const issue = visible.findIndex(d => d.warnings.length > 0);
    index = previous >= 0 ? previous : issue >= 0 ? issue : 0;
    renderMonths();
  }

  function renderMonths() {
    const monthData = new Map();
    for (const [i, d] of visible.entries()) {
      const key = d.date.slice(0, 7);
      if (!monthData.has(key)) monthData.set(key, []);
      monthData.get(key).push({day: d, index: i});
    }
    dayButtons.clear();
    monthPanels.clear();
    $("jump").replaceChildren(option("", "选择月份"));
    const fragment = document.createDocumentFragment();
    const showCount = $("mode").value === "count";
    for (const [month, group] of monthData) {
      const panel = element("section", undefined, "month");
      const top = element("div", undefined, "topline");
      const total = group.reduce((sum, entry) => sum + entry.day.count, 0);
      top.append(element("h2", month), element("span", format(total) + " 条"));
      const weekdays = element("div", undefined, "weekdays");
      for (const day of dayNames) weekdays.append(element("span", day));
      const grid = element("div", undefined, "grid");
      const first = C.ordinal(month + "-01");
      for (let i = 0; i < C.weekday(first); i++) grid.append(element("span"));
      const byDay = new Map(group.map(entry => [entry.day.ordinal, entry]));
      for (let offset = 0; offset < 31; offset++) {
        const n = first + offset;
        if (C.dateOf(n).slice(0, 7) !== month) break;
        const entry = byDay.get(n);
        if (!entry) {
          const inData = days[0].ordinal <= n && n <= days.at(-1).ordinal;
          grid.append(element("span", inData && !showCount ? offset + 1 : "", "out"));
          continue;
        }
        const d = entry.day;
        const level = C.level(d.count);
        const button = element("button", showCount ? d.count : offset + 1, "day");
        button.dataset.level = level;
        button.setAttribute("aria-pressed", "false");
        if (d.warnings.length) button.classList.add("flag");
        button.title = [d.date, d.count + " 条合成记录", ...d.warnings].join(" · ");
        button.setAttribute("aria-label", button.title);
        button.tabIndex = -1;
        button.onclick = () => {
          choose(entry.index);
          if (isNarrow()) {
            $("details").focus({preventScroll: true});
            $("details").scrollIntoView({block: "start"});
          }
        };
        button.onkeydown = event => {
          if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          choose(entry.index + (event.key === "ArrowLeft" ? -1 : 1));
          dayButtons.get(selected).focus();
        };
        dayButtons.set(d.date, button);
        grid.append(button);
      }
      panel.append(top, weekdays, grid);
      fragment.append(panel);
      monthPanels.set(month, panel);
      $("jump").append(option(month, month));
    }
    $("months").replaceChildren(fragment);
    choose(index);
  }

  function choose(position) {
    if (position < 0 || position >= visible.length) return;
    const old = dayButtons.get(selected);
    if (old) {
      old.setAttribute("aria-pressed", "false");
      old.tabIndex = -1;
    }
    index = position;
    const d = visible[index];
    selected = d.date;
    const button = dayButtons.get(d.date);
    button.setAttribute("aria-pressed", "true");
    button.tabIndex = 0;
    $("weekday").textContent = "合成记录 · 星期" + dayNames[C.weekday(d.ordinal)];
    $("date").textContent = d.date;
    $("breakdown").textContent = d.count + " 条 · " + d.base + " 个日文件 + " + (d.count - d.base) + " 个条目";
    $("warnings").hidden = !d.warnings.length;
    $("warnings").replaceChildren(...d.warnings.map(text => element("li", text)));
    $("fileTitle").textContent = "文件清单（" + d.count + "）";
    $("files").replaceChildren(...d.files.map(file => element("li", file)));
    $("files").scrollTop = 0;
    $("prev").disabled = index === 0;
    $("next").disabled = index === visible.length - 1;
    $("peak").disabled = !stats.peak;
  }

  function locate() {
    const target = dayButtons.get(selected);
    target.scrollIntoView({block: "center"});
    target.focus({preventScroll: true});
  }

  function download(text, filename, type) {
    const blob = new Blob([text], {type});
    const link = element("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  for (const key of ["archive", "practice", "local"]) $(key).onclick = () => useSource(key);
  for (const key of ["start", "end", "filter"]) $(key).onchange = apply;
  $("reset").onclick = reset;
  $("showAll").onclick = () => { reset(); $("filter").focus(); };
  $("prev").onclick = () => choose(index - 1);
  $("next").onclick = () => choose(index + 1);
  $("peak").onclick = () => {
    choose(visible.findIndex(d => d.date === stats.peak.date));
    if (!isNarrow()) locate();
  };
  $("locate").onclick = locate;
  $("jump").onchange = () => {
    const month = monthPanels.get($("jump").value);
    if (month) {
      month.scrollIntoView({block: "start"});
      month.querySelector("button").focus({preventScroll: true});
    }
    $("jump").value = "";
  };
  $("mode").onchange = renderMonths;
  $("csv").onclick = () => download(C.csv(visible), "synthetic-calendar.csv", "text/csv;charset=utf-8");
  $("list").onclick = () => download(sources[source], "synthetic-paths.txt", "text/plain;charset=utf-8");
  $("upload").onclick = () => $("file").click();
  $("file").onchange = async () => {
    const file = $("file").files[0];
    if (!file) return;
    $("file").value = "";
    try {
      if (file.size > C.limits.bytes) throw new Error("请选择不超过 2 MiB 的合成清单。");
      const text = new TextDecoder("utf-8", {fatal: true}).decode(await file.arrayBuffer());
      C.parse(text);
      sources.local = text;
      $("local").hidden = false;
      useSource("local");
      $("local").focus();
    } catch (error) {
      report((error instanceof TypeError ? "文件需使用 UTF-8 编码。" : error.message) + " 当前视图未改变。");
      $("upload").focus();
    }
  };
  useSource("archive");
})();
