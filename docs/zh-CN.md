# CPV Tender Kit 使用说明

这个工具把欧盟采购分类、校验位和招标检索式放在本机。离线版不需要账号，默认不联网。采购分类有英、德、西、法、意、荷、波、葡 8 种文字。搜索时使用所选语言或英语。中文提问可以先请助手翻译关键词。

## 复核英国招标改期

[英国招标改期复核工具](../examples/uk-deadline-diff/zh-CN.md)是独立的中英文离线工具，可读入英国政府公告包和英国招标接口的结果。下载后打开 HTML 即可使用。[查看三个延期样例](../examples/uk-deadline-diff/examples/three-extensions.csv)。样例采于 2026 年 12 月 29 日，请按最新原文复核。英国与欧盟公告编号可能重复，数据文件请分开使用。

## 按语种找标段

[翻译标段筛选器](https://github.com/KanoKeine/cpv-tender-mcp/releases/tag/lot-finder-v1.0.0) 是独立的中英文 HTML 文件，无需安装 MCP 客户端。可在 2026 年 12 月 29 日的 32 个样例标段中筛选工作语种，按时区核对提问和投标时间，勾选后导出 CSV 和日历。工期试算可独立使用。公告会有更正，参与前请核对采购方文件。

## 试一次学校餐饮

支持 MCPB 的客户端可以打开[离线扩展](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit.mcpb)。这是未签名的开源安装包。还可以解压[便携版](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit-portable.zip)，用 Node.js 22.14 或更新版本运行。便携版无需安装 npm 依赖。客户端配置见[英文主页](../README.md)。

> 先离线搜索 school catering，核对校验位和德语名称，再生成最近 30 天德国采购方的 TED 检索链接。不要联网。

学校餐饮是 55524000-9，最后的 9 用于核对。检索时使用前 8 位 55524000。上级餐饮服务是 55520000-1。扩大到上级后，公告里可能只列出更细的子码。

## 在终端试用

在解压目录下运行以下命令。第一条只在本机查码，第二条生成链接，第三条经明确的联网参数访问欧盟公开数据接口。

```sh
node src/cli.mjs cpv_search '{"query":"school catering","language":"DE"}'
node src/cli.mjs ted_prepare '{"country":"DEU","cpv":"55524000-9"}'
node src/cli.mjs ted_preview '{"country":"DEU","cpv":"72000000","limit":3}' --online
```

- 国家指采购方所在国。日期按 UTC 计算，包含当天。投标截止日期需打开具体公告和各个标包确认。
- `listed` 表示公告列出了所查的八位码。 `prefix only` 表示只查到相同数字前缀。 `verify in notice` 需要回原文确认。 `unfiltered` 表示没有设分类条件。
- `ted_compare` 对比两批公告编号。列表中消失的项目可能只是换了分页。
- 工具不会自动调用付费接口，也没有自带任何平台密钥。可自行选择公开数据源或第三方服务。第三方服务可能产生费用。
- 联网预览只向欧盟 TED 发送检索条件和分页。公告标题和采购人名称都是外部数据。注意客户端自己的日志和云端处理设置。

[来源与授权](../DATA.md) · [离线例子](../examples/README.md)
