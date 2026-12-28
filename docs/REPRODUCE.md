# 只读核对合成记录

完整检出可以核对已提交的 JSON 和路径。只有源代码与示例页时，也能验证内置快照和虚构练习。以下步骤均无需生成记录、访问账号或启动任何服务。

## 1. 读取历史正文

在 Git 仓库根目录运行这些只读命令。

```sh
git rev-parse HEAD
git show HEAD:days/2025-10-08.json
git show HEAD:entries/2025-10-08/02.json
git show HEAD:days/2026-11-25.json
```

记录第一条命令打印的版本号。后续核对同一版本时，可将下列命令中的 `HEAD` 换成该版本号。

| 文件 | 日历日期 | 生成批次时间（UTC+8） | 文件内编号 |
| --- | --- | --- | --- |
| [早期日文件](../days/2025-10-08.json) | 2025-10-08 | 2026-10-07 14:02:37.136743 | 未记录 |
| [同日附加条目](../entries/2025-10-08/02.json) | 2025-10-08 | 2026-10-07 14:08:23.972110 | 2 |
| [后期日文件](../days/2026-11-25.json) | 2026-11-25 | 2026-11-25 20:10:10.699132 | 1 |

上表是三个样本的正文核对结果。若要查某个文件在 Git 中的变更，可单独读取作者时间和提交时间。

```sh
git log -1 --format="%H %aI %cI %s" -- days/2025-10-08.json
```

Git 的两个时间和 `generated_at` 各有自己的含义。保留原始偏移量，避免将日历标签或提交时间当作工作发生的时间。

## 2. 核对路径清单

以下命令使用 Node.js 24 或更新版本，无需安装 npm 依赖。第一条查看工作目录。第二条使用已提交版本的文件名，适用于 POSIX shell。

```sh
node tools/calendar.cjs --summary
{ printf '%s\n' '# synthetic garden paths v1'; git ls-tree -r --name-only HEAD -- days entries; } | node tools/calendar.cjs --stdin --summary
```

工作目录中尚未提交、被移走或未检出的文件都可能造成差异。若本地没有 `days/` 和 `entries/`，可以直接核对内置 HTML 的历史快照。

```sh
node --test tests/calendar.test.cjs
```

测试从 [Calendar.html](../examples/Calendar.html) 读取内嵌清单，核对 414 个日期、414 个日文件、1,075 个附加条目和 1,489 个唯一路径。测试还会在内存里重建页面和示意图，检查它们与仓库版本一致。路径数量不等于提交数量。

## 3. 复现缺口练习

```sh
node tools/calendar.cjs --stdin --summary < examples/practice.txt
```

预期有 9 个自然日、13 条唯一记录、4 个待核对日期，最长连续段是 5 天。练习特意放入了不存在的记录间隔和一行重复路径。详见[逐日答案](data.md#缺口练习答案)。

## 4. 可选的本地查看与导出

工具把结果写到标准输出。下面的重定向命令另存报告，请使用未占用的文件名。

```sh
node tools/calendar.cjs --list > synthetic-paths.txt
node tools/calendar.cjs --html > Calendar.local.html
node tools/calendar.cjs --stdin --summary < synthetic-paths.txt
node tools/calendar.cjs --stdin --preview < synthetic-paths.txt > calendar-preview.svg
```

离线页按清单里的日期筛选，包含首尾两天。“格内”改为“文件数”，选择“每天至少 8 条”，内置快照有 33 天符合条件。点开任意一天可见对应路径。CSV 只含筛选后的汇总，TXT 则保留完整清单。
