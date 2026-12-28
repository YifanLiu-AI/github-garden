# GitHub Garden · 合成日历记录

**这里保存的是自动生成的 GitHub 贡献图合成数据。日历日期可能早于文件生成时间。记录和提交均不能作为真实开发活动、工时、研究或项目成果的证明。**

[![合成数据](docs/badges/data.svg)](docs/data.md)
[![离线核对](https://github.com/YifanLiu-AI/github-garden/actions/workflows/calendar.yml/badge.svg)](https://github.com/YifanLiu-AI/github-garden/actions/workflows/calendar.yml)
[![离线日历](docs/badges/offline.svg)](examples/Calendar.html)

[日文件](days/) · [同日附加条目](entries/) · [字段说明](docs/data.md) · [离线复核](docs/REPRODUCE.md)

## 为什么一条 2025 年的记录写着 2026 年？

打开 [`days/2025-10-08.json`](days/2025-10-08.json)，会看到两个不同的时间。

| 字段 | 文件里的值 | 含义 |
| --- | --- | --- |
| `calendar_date` | `2025-10-08` | 这条合成记录归入的日历日期 |
| `generated_at` | `2026-10-07T14:02:37.136743+08:00` | 生成器记录的实际生成批次时间 |

这条记录在 2026 年 10 月 7 日生成，归入 2025 年 10 月 8 日。原项目采用 UTC+8。Git 的作者日期和提交日期属于版本历史，核对生成时间请看 JSON 正文中的 `generated_at`。

## 一天的记录放在哪里？

同一个日历日期可以对应多个文件。以 2025 年 10 月 8 日为例。

| 文件 | 记录内容 |
| --- | --- |
| [days/2025-10-08.json](days/2025-10-08.json) | 当天的基础记录，早期格式只有四个字段 |
| [entries/2025-10-08/02.json](entries/2025-10-08/02.json) | 当天编号 02 的附加记录，保留自己的生成时间 |
| [entries/2025-10-08/03.json](entries/2025-10-08/03.json) | 当天编号 03 的附加记录 |

所以这一天有三条合成记录。早期日文件可以没有 `slot` 和 `color_seed`。较新的[日文件](days/2026-11-25.json)也会保存这些字段。`kind` 和 `notice` 标明数据来源与用途。

仓库保留原始 [`garden.py`](garden.py) 和历史服务配置，便于追溯文件来源。阅读和核对已有记录只需要文件本身。

## 离线核对已有历史

在完整检出中，用 Git 查看已提交的记录和同一天的文件名。

```sh
git show HEAD:days/2025-10-08.json
git ls-tree -r --name-only HEAD -- days/2025-10-08.json entries/2025-10-08/
```

用 Node.js 24 或更新版本统计本地工作目录中的合成路径，无需安装依赖。

```sh
node tools/calendar.cjs --summary
node --test tests/calendar.test.cjs
```

| 内置快照 | 数量 |
| --- | ---: |
| 覆盖日期 | 2025-10-08 至 2026-11-25 |
| 日文件 | 414 |
| 附加条目 | 1,075 |
| 唯一路径合计 | 1,489 |

上表按完整路径去重。文件名统计无法验证 JSON 内容、Git 历史或账号贡献。若工作目录与已提交版本不同，可按[复核步骤](docs/REPRODUCE.md)分别查看两份清单。

## 附带的日历视图

[下载离线日历](https://github.com/YifanLiu-AI/github-garden/raw/refs/heads/main/examples/Calendar.html)后，点任意一天可以看到当日路径。切到[虚构练习](examples/practice.txt)可核对闰日、缺号、缺日文件和重复行。页面导出的 CSV 每行都带 `synthetic=true`。

![合成路径快照，格子的颜色表示文件数量](docs/calendar.svg)

[数据与统计规则](docs/data.md) · [核对命令和预期结果](docs/REPRODUCE.md) · [项目需求](docs/PRD.md)
