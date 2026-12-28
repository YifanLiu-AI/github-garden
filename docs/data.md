# 合成记录、日期与统计规则

## JSON 正文

原项目把合成记录按日历日期分成日文件和附加条目。每个文件保留生成时的披露信息。完整检出中的 [早期日文件](../days/2025-10-08.json)、[附加条目](../entries/2025-10-08/02.json) 和 [后期日文件](../days/2026-11-25.json) 展示了两种字段组合。

| 字段 | 含义 | 核对时注意 |
| --- | --- | --- |
| `kind` | `synthetic-contribution-garden` | 表明这是合成日历记录 |
| `calendar_date` | `YYYY-MM-DD` 格式的归属日 | 应与路径中的日期相符，不能据此推断记录生成日 |
| `generated_at` | 带时区偏移的 ISO 8601 时间 | 记录生成批次时间。原项目采用 UTC+8，同一批记录可能共用时间 |
| `notice` | 自动生成声明 | 原文为 `Automatically generated; not genuine development activity.` |
| `slot` | 可选的日内编号 | 后期日文件使用 1，附加文件如 `02.json` 使用 2，早期日文件可缺省 |
| `color_seed` | 历史生成批次使用的色阶参数 | 早期文件可缺省。离线查看工具按路径计数，不使用此字段 |

同一个 `calendar_date` 可以对应不同的 `generated_at`。Git 作者时间、提交时间和网页显示日期也不能替代正文中的生成时间。查看[三个样本的具体时间](REPRODUCE.md#1-读取历史正文)。

## 路径清单

离线日历和命令行工具按路径计数，无法据此验证 JSON 里的字段。导入和导出时应始终保留合成声明。

## 从三行数据开始

把以下内容保存为 UTF-8 文本，保留第一行的合成声明。在[离线日历](../examples/Calendar.html)点「导入合成清单」。

```text
# synthetic garden paths v1
days/2032-02-28.json
entries/2032-02-28/02.json
days/2032-03-01.json
```

日历横跨 3 个自然日，合计 3 条记录。2 月 29 日为空，最长连续段只有 1 天。点「下载当前清单 TXT」能取回整份清单，「导出筛选结果 CSV」保存当前筛选后的每日统计。

## 文件格式

- 首行固定为 `# synthetic garden paths v1`，随后的每个非空行是一条路径。仅用于声明为合成的数据。
- 日文件用 `days/YYYY-MM-DD.json`。附加条目用 `entries/YYYY-MM-DD/NN.json`，两位编号为 `02` 到 `99`。目录分隔符统一用 `/`。
- 日期必须是有效的公历日期。单份文件不超过 2 MiB，首尾跨度最多 3,660 个自然日。大清单可按年份拆开查看。
- 同一路径出现多次只计一次，重复次数另列。路径或日期有误时，导入会停止并提示行号，页面保留上份数据。
- 本地命令只列出 `days/` 和 `entries/日期/` 下的普通 JSON 文件名，忽略链接条目。它不打开记录正文。

## 缺口练习答案

[练习清单](../examples/practice.txt)完全虚构。选中「待核对」后，点日历中带橙点的四天。

| 日期 | 记录数 | 原因 |
| --- | ---: | --- |
| 2032-02-29 | 0 | 闰日存在，但首尾范围内这一天没有文件 |
| 2032-03-01 | 2 | 有日文件和 `03.json`，中间跳过了 `02.json` |
| 2032-03-02 | 1 | 只有附加条目，缺少对应日文件 |
| 2032-03-03 | 1 | 同一日文件列了两次，重复的一行不计入总数 |

03-01 至 03-05 每天仍有文件，因此最长连续段是 5 天。筛选移除的日期会打断连续段。长度相同时取最早的一段，最高点并列时也取最早日期。清单只显示实际列出的文件，无法由最后的编号推断原本还应有多少条。

## 读懂 CSV

每行对应一个匹配日期。`synthetic` 固定为 `true`。`date` 是路径日期，`file_count` 等于 `day_file` 与 `entry_files` 之和。`duplicates` 表示忽略的重复行数，`missing_entry_numbers` 用竖线分隔缺失的附加编号，`needs_review` 标记该日是否需要检查。CSV 用于阅读和分析，重新导入日历请用 TXT 清单。

## 核对页面与示意图

仓库中的 [Calendar.html](../examples/Calendar.html) 内嵌发布时的合成清单和一份练习。工具默认统计本地检出的文件名。若目录后来有变化，可以在页面选择内置清单并下载 TXT，重算发布时的统计。

```bash
node tools/calendar.cjs --stdin --summary < synthetic-paths.txt
node tools/calendar.cjs --stdin --preview < synthetic-paths.txt > calendar-preview.svg
node --test tests/calendar.test.cjs
```

测试会从页面内嵌的清单重建 HTML 和 README 示意图，并逐字比较。示意图展示全量统计及开头最多三个月的月份明细。
