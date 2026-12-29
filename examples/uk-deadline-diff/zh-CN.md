# UK Deadline Diff 英国招标改期复核

[下载单文件](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/uk-diff-v1.0.0/UK-Deadline-Diff-1.0.html) · [含源码和命令行的完整包](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/uk-diff-v1.0.0/UK-Deadline-Diff-1.0.zip) · [样例来源](examples/SOURCES.md)

直接打开 HTML，切换到“简体中文”。不需要注册或输入密钥。

## 用一组真实记录试一下

1. 选择“时间有变”，再搜索 Durham。2026 年 12 月 29 日取回的[原公告](https://www.find-tender.service.gov.uk/Notice/114453-2026)和[更新公告](https://www.find-tender.service.gov.uk/Notice/121663-2026)把截止时间分别写成 2027 年 1 月 13 日 23:59:59 和 1 月 27 日 10:00:00，均为 UTC。
2. 切到上海时区，会分别看到 1 月 14 日上午 7:59:59 和 1 月 27 日 18:00。原始时间保留在历史和 CSV 里。
3. 切回全部，搜索 Swanage。6 份公告指向相同的截止时间。再搜索 Merton，只有日期，没有明确时刻，因此不会生成日历事件。

样例选取 18 条政府记录，跳过 1 条采购规划更新。余下 17 条涉及 7 个采购项目，其中 3 个延期、2 个最新时间与前一次相同、1 个含取消标记、1 个只给日期。实时状态请按采购方最新文件核实。

## 导入自己的公告

已有项目编号时，可直接使用[英国政府的开放数据](https://www.gov.uk/government/publications/open-contracting)。保存项目的 OCDS 公告包后，点“打开 JSON”替换示例。

如果需要先找项目，可选用我们维护的 [RapidAPI 英国招标接口](https://rapidapi.com/zouBao/api/uk-find-a-tender-deadline-tracker?utm_source=github&utm_medium=readme_cn&utm_campaign=uk_deadline_diff)。它有免费和付费方案，调用前核对额度及费用。先在平台的 `POST /v1/tenders` 试用 `{"days":1,"upcomingOnly":false}`，保存完整响应。保留 `scanned` 和 `capped`。接口最多先取 50 条招标阶段记录，再按买家、标题或 CPV 前缀筛选。即便没有返回结果，也不能认定没有商机。

导入清单后，点击每个项目下的“官方 JSON”。保存响应，使用“补充历史”合并。单页可能漏掉更新，缺少公告不代表撤销。请按源链接核实原文。英国公告编号可能与欧盟 TED 重复，勿将英国 CSV 放入只支持欧盟公告的软件。

工具按项目编号和公告编号合并重复记录，按发布时间比较最近两次观察到的截止字段。缺失的字段不会自行补全。完整历史 CSV 包含筛选结果里的所有版本。每次最多 100 个 UTF-8 文件、合计 12 MiB 和 5,000 条记录。关闭页面或还原示例会清空导入的数据。

日历仅含有明确时刻、未过期、无冲突且状态有效的 OCDS 格式记录。它不会自动同步，也不会删除旧事件。若官方文件显示存在下一页，请下载单个项目的完整历史。请逐项检查报名、提问、分标段和最终投标时间。

完整包内的命令行需要 Node.js 22.14 或更高版本，详见[英文指南](README.md)。只有显式执行 `fetch` 才会向英国政府发送指定的公开项目编号。程序不会请求 RapidAPI，切勿将密钥或请求头放进导入文件。

代码按 [MIT](LICENSE) 提供。样例包含英国 Cabinet Office 发布的 Find a Tender 公共部门信息，遵循 [OGL v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)。工具由 Kanokeine Tools 在 AI 辅助下独立制作。
