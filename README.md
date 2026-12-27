# GitHub Garden · 合成日历

[![日历检查](https://github.com/YifanLiu-AI/github-garden/actions/workflows/calendar.yml/badge.svg)](https://github.com/YifanLiu-AI/github-garden/actions/workflows/calendar.yml)
[![合成数据](docs/badges/data.svg)](docs/data.md)
[![离线 HTML](docs/badges/offline.svg)](examples/Calendar.html)
[![工具使用 Node.js 24](docs/badges/node.svg)](tools/calendar.cjs)

用一份合成数据学会读日历图。点开任意一天，看它为什么比旁边的格子颜色深。切到「缺口练习」，找出漏掉的闰日和重复的路径。

**这里的记录全部是合成数据，不代表真实 GitHub 贡献、开发工作量或研究产出。**

[下载离线日历](https://github.com/YifanLiu-AI/github-garden/raw/refs/heads/main/examples/Calendar.html) · [查看练习清单](examples/practice.txt) · [了解统计规则](docs/data.md)

![合成清单的总数与最初三个月的日历，格子中显示日期，颜色表示文件数量](docs/calendar.svg)

## 先点开一天

把 [Calendar.html](examples/Calendar.html) 保存到电脑，用浏览器打开。如果 GitHub 显示源码，点文件右上角的 **Download raw file**。只需这一个文件，无需登录或安装依赖。

1. 点 **查看最高点**。2025 年 11 月 4 日有 1 个日文件和 11 个附加条目，合计 12 条。展开文件清单就能逐个核对。
2. 把 **格内** 改成 **文件数**，再筛选 **每天至少 8 条**。内置样本里共有 33 天符合条件。
3. 点 **缺口练习**，选择 **待核对**。这份额外编写的虚构练习有 4 个橙点。看看 2032 年 2 月 29 日和 3 月 1 日的缺口有什么不同。

日期筛选包含首尾两天。导出的 CSV 只保留筛选结果，每行都标有 `synthetic=true`。导入自己的合成清单后，数据只留在当前页面。

## 这些数字从哪里来？

内置日历取自仓库中 2025-10-08 至 2026-11-25 的合成文件名快照。

| 统计项 | 数量 | 怎么算 |
| --- | ---: | --- |
| 日文件 | 414 | [days/](days/) 中每个日期一个文件 |
| 附加条目 | 1,075 | [entries/](entries/) 中按日期存放，从 `02.json` 开始 |
| 合成记录 | 1,489 | 两类文件按唯一路径合计 |
| 最长连续日期 | 414 天 | 每天至少有一个文件，按自然日相邻 |

图里统计的是文件名所标的日期。文件内容、Git 历史和账号信息都不参与计算。仓库保留了早期用于生成合成历史的 `garden.py`，日历和测试独立运行，查看样本无需启动历史代码。

## 从本地清单复现

安装 Node.js 24 后，在仓库根目录执行下面的命令。不需要安装 npm 包。

```bash
node tools/calendar.cjs --summary
node tools/calendar.cjs --list > synthetic-paths.txt
node tools/calendar.cjs --html > Calendar.local.html
```

第一条打印当前检出的目录统计。第二条输出可在页面导入的合成路径清单。第三条生成包含当前数据的新日历。输出文件请选用未占用的名字。

只有练习文件也可以复现。第一条应输出 9 个自然日、13 条唯一记录、4 个待核对日期和 5 天最长连续段。

```bash
node tools/calendar.cjs --stdin --summary < examples/practice.txt
node --test tests/calendar.test.cjs
```

## 项目结构

| 路径 | 用途 |
| --- | --- |
| [examples/](examples/) | 可直接打开的离线页和虚构练习 |
| [calendar/](calendar/) | 统计规则、日历界面和示意图 |
| [tools/calendar.cjs](tools/calendar.cjs) | 只读目录统计与本地报告 |
| [tests/](tests/) | 日期、重复、缺口、筛选和重建测试 |
| [产品需求](docs/PRD.md) · [数据说明](docs/data.md) | 设计目标、核对方法与练习答案 |
