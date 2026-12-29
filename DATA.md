# Sources and reuse

## Classifications

Source • TED, Supplement to the Official Journal of the European Union. © European Union, 1998–2026. [CPV 2008 main vocabulary](https://ted.europa.eu/en/simap/cpv), Annex I to [Commission Regulation (EC) No 213/2008](https://eur-lex.europa.eu/eli/reg/2008/213/oj). See the [TED legal notice](https://ted.europa.eu/en/legal-notice), [EUR-Lex notice](https://eur-lex.europa.eu/content/legal-notice/legal-notice.html?locale=en) and, where applicable, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The compressed data file contains 9,454 main vocabulary codes with the published verification digit plus English, German, Spanish, French, Italian, Dutch, Polish and Portuguese labels. We selected these columns from the XML, normalized whitespace and Unicode, and compressed the resulting JSON. No supplementary vocabulary or notice database is bundled. Ranking, shortcuts and prefix navigation were added for this project. They are independent interpretations. The original vocabulary governs.

## Reproduce the index

Download the [official XML archive](https://ted.europa.eu/documents/d/ted/cpv_2008_xml). The archive uses Deflate64. Extract only the main vocabulary file with a compatible extractor and pass that unmodified XML to Python 3.

```sh
unzip -p cpv_2008_xml.zip cpv_2008.xml > cpv_2008.xml
python3 scripts/index.py cpv_2008.xml
npm test
```

| Object | SHA-256 |
| --- | --- |
| Source archive | `4129cbbce332c89ee7ce49b74aefa02f31848480d4c885f91cfb015191259146` |
| Uncompressed cpv_2008.xml | `542fb7a8f35f5d0e377fd0ee621e78d0804705578c4c913dc90ec012310e59ff` |

If the digest changes, check the new source and any format or licence changes before indexing it. Compare the decompressed JSON when gzip implementations differ.

## Public notice preview

The optional network command uses only the [official TED Search API](https://docs.ted.europa.eu/api/latest/search.html). Selected fields are localized when available, deduplicated, shortened and reformatted. The original documents and any corrections remain authoritative. Respect source terms, privacy rights and any third-party restrictions. The offline bundle has no archive of buyer names or tender announcements. Its test data are fictional.

## Software

The MIT licence in LICENSE covers our code and illustrations. Data and bundled third-party dependencies retain their own terms. Distribution packages include THIRD-PARTY.txt. We made this project with generative AI assistance. It runs without an AI provider. This project is independent of the European Union and the Publications Office.
