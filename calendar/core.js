"use strict";

// Every source, including imported path lists and exported rows, is synthetic.
const SyntheticCalendar = (() => {
  const header = "# synthetic garden paths v1";
  const dayMs = 86400000;
  const palette = ["#eef0e9", "#d2ebc8", "#96d3a7", "#50ad87", "#227e6c", "#0d534e"];
  const limits = {bytes: 2 * 1024 * 1024, days: 3660};

  function ordinal(iso) {
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(iso) || iso.startsWith("0000")) return NaN;
    const t = Date.parse(iso + "T00:00:00Z");
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== iso) return NaN;
    return t / dayMs;
  }

  const dateOf = n => new Date(n * dayMs).toISOString().slice(0, 10);
  const weekday = n => (new Date(n * dayMs).getUTCDay() + 6) % 7;
  const level = n => n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : n <= 7 ? 4 : 5;

  function parse(input) {
    if (typeof input !== "string" || new TextEncoder().encode(input).length > limits.bytes) {
      throw new Error("请选择不超过 2 MiB 的合成路径清单。");
    }
    const lines = input.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
    if (lines[0] !== header) throw new Error("清单首行应为 " + header + "，仅支持合成数据。");
    const dates = new Map();
    let first = Infinity, last = -Infinity;
    for (let i = 1; i < lines.length; i++) {
      const path = lines[i].trim();
      if (!path) continue;
      const match = /^(?:days\/(\d{4}-\d\d-\d\d)|entries\/(\d{4}-\d\d-\d\d)\/(\d\d))\.json$/.exec(path);
      const n = match ? ordinal(match[1] || match[2]) : NaN;
      if (!Number.isFinite(n) || (match[3] && Number(match[3]) < 2)) {
        throw new Error("第 " + (i + 1) + " 行路径无效，请检查目录、日期与两位条目编号。");
      }
      first = Math.min(n, first);
      last = Math.max(n, last);
      if (last - first + 1 > limits.days) throw new Error("时间跨度超过 3,660 天，请分段查看。");
      if (!dates.has(n)) dates.set(n, {files: new Map(), duplicates: 0});
      const group = dates.get(n), number = match[3] ? Number(match[3]) : 1;
      if (group.files.has(number)) group.duplicates++;
      else group.files.set(number, path);
    }
    if (!dates.size) throw new Error("清单中没有合成路径。");
    const days = [];
    for (let n = first; n <= last; n++) {
      const {files, duplicates} = dates.get(n) || {files: new Map(), duplicates: 0};
      const numbers = [...files.keys()].sort((a, b) => a - b);
      const gaps = [];
      for (let i = 2; i <= numbers[numbers.length - 1]; i++) {
        if (!files.has(i)) gaps.push(String(i).padStart(2, "0"));
      }
      const warnings = [];
      if (!files.size) warnings.push("这一天没有文件");
      else if (!files.has(1)) warnings.push("缺少日文件");
      if (gaps.length) warnings.push("缺少编号 " + gaps.join("、"));
      if (duplicates) warnings.push("已忽略 " + duplicates + " 条重复路径");
      days.push({
        date: dateOf(n), ordinal: n, count: files.size, base: Number(files.has(1)),
        files: numbers.map(k => files.get(k)), duplicates, gaps, warnings,
      });
    }
    return days;
  }

  function select(days, start, end, mode = "all") {
    const filters = {
      all: () => true,
      recorded: d => d.count > 0,
      empty: d => !d.count,
      dense: d => d.count >= 8,
      review: d => d.warnings.length > 0,
    };
    if (!Object.hasOwn(filters, mode)) throw new Error("请选择有效筛选条件。");
    if (![start, end].every(date => Number.isFinite(ordinal(date))) || start > end) {
      throw new Error("请填写有效的日期范围，起始日不晚于结束日。");
    }
    return days.filter(d => d.date >= start && d.date <= end && filters[mode](d));
  }

  function summary(days) {
    let records = 0, base = 0, duplicates = 0, issues = 0, blank = 0;
    let current = 0, previous, longest = 0, from = null, to = null, peak = null;
    for (const d of days) {
      records += d.count;
      base += d.base;
      duplicates += d.duplicates;
      if (d.warnings.length) issues++;
      if (!d.count) blank++;
      if (d.count > 0 && (!peak || d.count > peak.count)) peak = {date: d.date, count: d.count};
      current = !d.count ? 0 : previous + 1 === d.ordinal ? current + 1 : 1;
      previous = d.ordinal;
      if (current > longest) {
        longest = current;
        from = dateOf(d.ordinal - current + 1);
        to = d.date;
      }
    }
    return {
      synthetic: true, dates: days.length, records, base, extras: records - base,
      duplicates, issues, blank, longest, from, to, peak,
    };
  }

  function csv(days) {
    const rows = ["synthetic,date,file_count,day_file,entry_files,duplicates,missing_entry_numbers,needs_review"];
    for (const d of days) {
      rows.push(["true", d.date, d.count, d.base, d.count - d.base, d.duplicates,
        d.gaps.join("|"), Boolean(d.warnings.length)].join(","));
    }
    return rows.join("\r\n") + "\r\n";
  }

  return {header, limits, ordinal, dateOf, weekday, level, palette, parse, select, summary, csv};
})();
if (typeof module !== "undefined") module.exports = SyntheticCalendar;
