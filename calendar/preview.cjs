"use strict";

const calendar = require("./core.js");

// A README-sized diagram of the first three months, using only validated dates and counts.
module.exports = function preview(days) {
  const summary = calendar.summary(days);
  const months = [...new Set(days.map(d => d.date.slice(0, 7)))].slice(0, 3);
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="540" viewBox="0 0 1080 540" role="img" aria-labelledby="title desc">',
    '<title id="title">GitHub Garden 合成日历</title>',
    '<desc id="desc">上方是整份合成清单的文件总数与最长连续日期，下方按月展示部分数据。颜色越深，单日文件越多。与真实贡献无关。</desc>',
    '<rect width="1080" height="540" rx="20" fill="#f4f5ed"/>',
    '<g font-family="Hiragino Sans GB,Microsoft YaHei,Noto Sans CJK SC,sans-serif" fill="#173934">',
  ];
  const text = (x, y, size, label, attr = "") => {
    svg.push('<text x="' + x + '" y="' + y + '" font-size="' + size + '" ' + attr + ">" + label + "</text>");
  };
  text(35, 49, 26, "GitHub Garden", 'font-family="Georgia,serif" font-weight="bold"');
  text(1045, 48, 17, "合成样本　·　不代表真实贡献", 'fill="#875011" text-anchor="end"');
  text(35, 96, 17, "整份清单", 'fill="#53675e"');
  text(35, 128, 23, days[0].date + " — " + days.at(-1).date);
  for (const [x, label, value] of [
    [430, "合成文件", summary.records], [650, "最长连续", summary.longest + " 天"], [865, "待核对", summary.issues + " 天"],
  ]) {
    text(x, 96, 16, label, 'fill="#53675e"');
    text(x, 132, 30, value, 'font-weight="bold"');
  }
  months.forEach((month, index) => {
    const group = days.filter(d => d.date.startsWith(month));
    const x = (1080 - months.length * 340) / 2 + index * 340;
    svg.push('<rect x="' + (x + 4) + '" y="156" width="330" height="319" fill="white" rx="15" stroke="#d9e2da"/>');
    text(x + 26, 192, 20, month, 'font-weight="bold"');
    text(x + 309, 192, 15, calendar.summary(group).records + " 条", 'fill="#42665a" text-anchor="end"');
    const offset = calendar.weekday(calendar.ordinal(month + "-01"));
    [..."一二三四五六日"].forEach((word, i) => {
      text(x + 45 + i * 41, 224, 14, word, 'fill="#61756b" text-anchor="middle"');
    });
    for (const d of group) {
      const day = Number(d.date.slice(-2)), position = day - 1 + offset;
      const left = x + 28 + (position % 7) * 41, top = 235 + Math.floor(position / 7) * 38;
      const level = calendar.level(d.count);
      svg.push('<rect x="' + left + '" y="' + top + '" width="34" height="33" rx="7" fill="' + calendar.palette[level] + '"/>');
      text(left + 17, top + 22, 15, day, 'fill="' + (level > 3 ? "#fff" : "#173934") + '" text-anchor="middle"');
      if (d.warnings.length) svg.push('<circle cx="' + (left + 30) + '" cy="' + (top + 4) + '" r="4" fill="#bf580a"/>');
    }
  });
  text(34, 516, 15, "按日分组　/　方格中的数字是日期，颜色表示当天的合成文件数。", 'fill="#4b645a"');
  text(815, 516, 14, "少");
  calendar.palette.forEach((color, i) => {
    svg.push('<rect x="' + (846 + 28 * i) + '" y="500" width="21" height="21" fill="' + color + '" stroke="#ccdbd1" rx="4"/>');
  });
  text(1025, 516, 14, "多");
  svg.push("</g></svg>");
  return svg.join("\n") + "\n";
};
