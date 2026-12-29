# UK Deadline Diff

A second notice can move a deadline, leave it unchanged or omit it altogether. Compare observed UK Find a Tender releases for the same procurement. Open the linked notices to decide what the change means for your bid.

[Download the single HTML file](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/uk-diff-v1.0.0/UK-Deadline-Diff-1.0.html) · [Source, command line and examples](https://github.com/KanoKeine/cpv-tender-mcp/releases/download/uk-diff-v1.0.0/UK-Deadline-Diff-1.0.zip) · [简体中文](zh-CN.md) · [CSV of three extensions](examples/three-extensions.csv)

![Three UK procurement deadlines in January 2027 changed from the 7th, 11th and 13th to the 14th, 25th and 27th. The chart is a snapshot.](examples/changes.svg)

## Try a two-minute review

1. Download the HTML file and open it locally in a modern browser. No sign-in or installation. The example uses selected UK government records retrieved on **29 December 2026**.
2. Filter by **Deadlines moved**. Three of the seven processes show an extension. Type `Durham` and look at the jump from 13 January at 23:59:59 to 27 January at 10:00 UTC.
3. Compare the [earlier release](https://www.find-tender.service.gov.uk/Notice/114453-2026), [update](https://www.find-tender.service.gov.uk/Notice/121663-2026) and [official process JSON](https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages/ocds-h6vhtk-07c9bd). Check the latest buyer documents before relying on a deadline.
4. Clear the search and return to **All processes**. Search for `Swanage` to see six notices with the same timestamp for the deadline. Search for `Merton` for a date with no time. The tool keeps that date out of the calendar.

This historical selection contains 18 records. One planning update is skipped, leaving 17 records across seven processes. Two latest pairs have the same end time and one record carries a cancellation tag. A missing deadline or a missing row alone never indicates cancellation.

## Start with a shortlist

**Already have an OCID?** Get the [UK government's Find a Tender data](https://www.gov.uk/government/publications/open-contracting). The official process endpoint takes the public contracting process identifier at the end of the path. Save the JSON response and choose **Open JSON**. This replaces the demo.

**Need a discovery feed?** We also maintain [UK Find a Tender Deadline Tracker on RapidAPI](https://rapidapi.com/zouBao/api/uk-find-a-tender-deadline-tracker?utm_source=github&utm_medium=readme&utm_campaign=uk_deadline_diff). It provides normalized discovery results with CPV prefix, buyer and title filters. Check your plan and quota before sending a request. The listing includes free and paid tiers. This tool makes no RapidAPI requests and never asks for your key.

Try this body on the provider page for `POST /v1/tenders`.

```json
{"days":1,"upcomingOnly":false}
```

Save the **response body** as JSON. Keep `scanned` and `capped`. Start broad and add a filter such as `"cpvPrefix":"72"` after checking coverage. Filters apply to a single page of up to 50 tender-stage releases. A busy window can omit matches. That feed can miss later updates published under different tags. Empty results are inconclusive.

- Use **Open JSON** for a new shortlist. An array of tracker rows also works, but loses page-level coverage information.
- Open **Official JSON** for an individual process, save the response, then choose **Add history**. Add multiple files together for several processes. The links point to Find a Tender, built from validated UK identifiers. There is no silent background lookup.
- In **View history**, compare the exact source timestamps in publication order. The selected display time zone only changes the on-screen clock. Source dates and CSV values remain intact.
- Review a different time period with a **fresh** import. Missing rows in a new page never delete older observations when using Add history. Reset the demo to clear your own data.

The local reader accepts up to 100 UTF-8 JSON files, 12 MiB total and 5,000 input records. It supports UK OCDS release packages, direct tracker responses and tracker row arrays. It does not accept TED data. UK and EU notice numbers can overlap. Keep UK CSVs separate from EU shortlists.

## What the exports mean

| Output | Scope |
| --- | --- |
| Summary CSV | One row per matching OCID. Inspect the signal before treating any row as current. |
| History CSV | Observations in publication order within each matching OCID. Planning-only entries are omitted. Conflicting copies remain visible. |
| Calendar | Future, explicitly timed, active, unambiguous OCDS observations in the current filter. Tentative static events, no alarms or invitations. |

Both CSVs contain UK-specific headings and source URLs. Each export includes all filtered matches, including results beyond the first visible page. The calendar is a snapshot. A second import may duplicate events or leave old dates behind. Check the source again and remove outdated events manually. If an official file indicates further pages, calendar export is withheld. Obtain a complete process response. The format does not authenticate the publisher or establish that a package is complete.

## Command line

Use Node.js 22.14 or later. No dependencies. Run these in the extracted directory. Choose fresh output names.

```sh
node cli.cjs review examples/december-2026.json
node cli.cjs changes examples/december-2026.json > changed.csv
node cli.cjs history examples/december-2026.json > releases.csv
node cli.cjs list examples/december-2026.json > overview.csv
node --test tests/review.test.cjs
```

The optional `fetch` command requests one specified public OCID over HTTPS directly from Find a Tender, with no credentials or redirects. It prints the complete response. It can include contact details. Keep those files private. The other commands only read local inputs.

```sh
node cli.cjs fetch ocds-h6vhtk-07c9bd > durham.json
node cli.cjs review durham.json
node cli.cjs calendar durham.json > tentative.ics
```

Calendar exits with status 2 and no event data if nothing qualifies. A shell can still create an empty file on redirection. Check the exit status. Use `node build.cjs` to rebuild the HTML from the included source and data.

## Method and limits

- Group by OCID and UK release ID. Sort by release publication time, normalizing explicit offsets to UTC. An identical observation appearing twice counts once. The latest **two observed releases** determine the summary signal. Earlier changes are still in the history.
- Use `tender.tenderPeriod.endDate` and its tracker equivalent. Keep dates lacking a time separate. A partial release can omit fields. This is a field comparison, not a compiled OCDS record. No assumption is made about what a missing field replaced. The tool cannot determine eligibility, lot deadlines, clarifications or other dates outside that field.
- Check conflicting copies, tied publication times, differing tender IDs, unexpected stages, cancellations, inactive statuses and imprecise times manually. A review after an apparent closure is also excluded from calendars. Distinct CPV codes and the most recent observed buyer or title are shown as aids to searching. Review the original record for current details.
- The HTML works locally. Its source links and the optional provider link only open when followed. Imported content stays in memory until reset or close. The CSV exporter quotes cells and prefixes suspicious spreadsheet expressions. Treat all external data as untrusted.

## Sources and licence

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Cabinet Office, [Find a Tender](https://www.find-tender.service.gov.uk/), retrieved 29 December 2026. [Source index](examples/SOURCES.md). Examples select fields, omit contact data, group releases and convert timestamps. See the [OCDS release reference](https://standard.open-contracting.org/latest/en/schema/reference/) for the underlying format.

[MIT](LICENSE) covers the software. Independent work by Kanokeine Tools with AI assistance. No public body endorses this tool. The snapshot does not establish that any tender is still open.
