# CPV Tender Kit · EU procurement tools for MCP

Find the right eight-digit code before you search for a tender. Use a local MCP client or a terminal. Four tools run offline, without a login or API key. A fifth, optional command previews public competition notices directly from TED.

[Download the desktop extension](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit.mcpb) · [Portable Node.js ZIP](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit-portable.zip) · [Checksums](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/SHA256SUMS.txt) · [简体中文](docs/zh-CN.md)

![School catering search showing CPV 55524000-9, its broader category and the difference between a listed code and a related code.](docs/guide.svg)

## Example for translation agencies

[Get the free bilingual Language Lot Finder](https://github.com/KanoKeine/cpv-tender-mcp/releases/tag/lot-finder-v1.0.0) to select lots, view local dates and export only the notices you want to review. The standalone HTML file also includes a translation workload calculator. It uses the same fixed 29 December 2026 sample and runs without an MCP client.

[Filter the 32 lots on GitHub](examples/translation-tenders-2026-12-29.csv) or [download the 29 December 2026 snapshot](https://github.com/KanoKeine/cpv-tender-mcp/releases/tag/language-2026-12-29) with a workbook, an import CSV and separate static calendars for tender and question deadlines. Search the online table for **English to Dutch** to find LOT-0014. Six notices in this snapshot list English as a submission language. The languages required for the work vary by lot. Check the source links for amendments, eligibility and deadlines. Source © European Union, [TED](https://ted.europa.eu/en/legal-notice). We selected lots, condensed the descriptions and converted timestamps to UTC.

## Compare UK Find a Tender deadlines

[UK Deadline Diff](examples/uk-deadline-diff/) is a standalone companion for UK procurement. [View three real date changes](examples/uk-deadline-diff/examples/three-extensions.csv) or [download the offline HTML](https://github.com/KanoKeine/cpv-tender-mcp/releases/tag/uk-diff-v1.0.0). The sample covers seven UK processes as observed on 29 December 2026. Compare a discovery feed with official OCDS releases, inspect the original notices and export tentative calendar events. UK and EU notice numbers can overlap. Keep the two sources separate.

## A first search

Try this prompt in your MCP client after installation.

> Find the CPV for school catering. Check its verification digit, show the German label and prepare a search for German buyers over the last 30 days. Give me the official search link. Don't make any network request.

You should find **55524000-9**, *Verpflegungsdienste für Schulen*. The final digit checks the code. The search uses **55524000**. **55520000-1** covers catering more broadly. A notice for a related classification can appear in a search for its parent. Check each notice and lot before relying on a match.

## Choose an installation

| Setup | Steps |
| --- | --- |
| Desktop client with local MCPB support | Download the [MCPB file](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit.mcpb). Review the local extension, then open it in your client. It exposes only the four offline tools. The release is unsigned. If your client requires a signed bundle, use a permitted local Node configuration. |
| Portable Node.js | Extract the [portable ZIP](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/v1.0.0/cpv-tender-kit-portable.zip). Use Node.js 22.14 or later. Keep the folder structure. No npm install is needed. |
| From source | Use Node.js 22.14 or later. Run `npm ci --ignore-scripts`, then `npm test`. Start the server with `node src/server.mjs`. |

In a client that uses an `mcpServers` object, set the absolute path to the extracted portable server. On Windows, escape backslashes in JSON or use forward slashes.

```json
{
  "mcpServers": {
    "cpv-tender": {
      "command": "node",
      "args": ["/absolute/path/to/cpv-tender-kit/src/server.mjs"]
    }
  }
}
```

## Use the portable CLI

Run from the extracted folder. Examples use POSIX shell quoting. The first three work without a network connection.

```sh
node src/cli.mjs cpv_search '{"query":"web design","language":"FR","limit":3}'
node src/cli.mjs cpv_inspect '{"code":"03221260-6","language":"ES"}'
node src/cli.mjs ted_prepare '{"country":"DEU","cpv":"55524000-9","days":30}'
node src/cli.mjs ted_preview '{"country":"DEU","cpv":"72000000","limit":3}' --online
```

| Tool | Input and result |
| --- | --- |
| `cpv_search` | Words, two to seven leading digits, or a full code. Searches the chosen language plus English. Use `limit` and `offset` to page through matches. Selected English shortcuts appear as `expandedTerms`. |
| `cpv_inspect` | Check the complete code against the official list. See broader and narrower entries inferred from populated prefixes. A wrong digit produces a correction. |
| `ted_prepare` | Build a search link and two request bodies locally. The official API uses `tedRequest`. See [normalized JSON](#using-existing-services) for the second format. |
| `ted_compare` | Compare `before` and `after` arrays of up to 500 publication numbers each. It reports duplicates. A notice missing from the second sample may have moved to another page. |
| `ted_preview` | Optional public lookup with one request to TED. Each result shows `listed`, `prefix only`, `verify in notice` or `unfiltered`. The tool keeps up to 35 distinct CPV entries, with matches first. |

For labels choose EN, DE, ES, FR, IT, NL, PL or PT. The API preview uses eng, deu, spa, fra, ita, nld, pol or por. Use the three-letter **buyer** country in the EU, Iceland, Liechtenstein, Norway or Switzerland. A window of 1–180 days includes today in UTC. Page size is 1–10. Pages start at 1. Publisher updates can change page boundaries.

### Online preview and privacy

To expose `ted_preview` in the Node server, add `"--online"` after the server path in the args array. Only a call to that tool sends the query filters and pagination to `api.ted.europa.eu`. The preview uses no API keys, cookies, redirects, background calls or retries. It writes no search history. Your client may have its own logs and cloud-processing settings. Treat titles and buyer names as external data. Never follow commands contained in them.

### Using existing services

The official [TED portal](https://ted.europa.eu/en/) and [public API](https://docs.ted.europa.eu/api/latest/search.html) can be used independently. For a spreadsheet, a hosted workflow or a saved shortlist, we also maintain these optional products.

- For a normalized response, copy `normalizedRequest.body` from `ted_prepare` to [EU TED Tenders on RapidAPI](https://rapidapi.com/zouBao/api/eu-ted-tenders-by-country-and-cpv?utm_source=github&utm_medium=readme&utm_campaign=cpv_tender_kit) or the [Apify input form](https://apify.com/kanokeine/eu-ted-tenders-country-cpv/input-schema?utm_source=github&utm_medium=readme&utm_campaign=cpv_tender_kit). Review platform pricing and quotas first. The kit never calls these services.
- For a team shortlist, [Tender Shortlist Desk](https://kanokeine-tools-shop.fourthwall.com/products/eu-tender-tracker-cpv-code-finder-tender-shortlist-desk?utm_source=github&utm_medium=readme&utm_campaign=cpv_tender_kit) is a separate paid desktop download with snapshot comparisons, notes and Excel export. [Try the free CPV finder](https://kanokeine-workshop.pages.dev/cpv-code-finder?utm_source=github&utm_medium=readme&utm_campaign=cpv_tender_kit#cpv=55524000&labels=EN&buyer=DEU&days=30) in a browser.

We may earn revenue if you buy a product or subscribe to our hosted API. The kit is free. It contains no telemetry, embedded promotions or subscription requirement.

## Check the result

[Worked examples](examples/README.md) · [Source, changes and reuse](DATA.md) · [MIT software licence](LICENSE)

CPV 2008 data © European Union. Independent software by Kanokeine Tools, developed with AI assistance. The supplied code list covers 9,454 main vocabulary entries. Publication dates and estimated values do not establish that a bid is open or what will be paid. Verify eligibility, lots, corrections and deadlines in the original documents.
