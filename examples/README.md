# Three checks you can repeat

All examples below work offline from the portable ZIP or a prepared source checkout.

### A leading zero matters

```sh
node src/cli.mjs cpv_inspect '{"code":"03221260-6","language":"ES"}'
```

The result gives *Champiñones*, with *Mushrooms* in English. Keep CPV codes as strings in spreadsheets and JSON. Try `03221260-5` and the tool will flag the incorrect digit.

### The buyer country is independent of the language

```sh
node src/cli.mjs cpv_search '{"query":"conception sites","language":"FR"}'
node src/cli.mjs ted_prepare '{"country":"BEL","cpv":"72413000-8","language":"fra","days":14}'
```

The search identifies website design services. The prepared body uses `72413000`. It selects Belgian buyers. A preferred language affects notice text when available. It does not filter for a delivery location. Open the official link yourself to see current results.

### A missing ID may have moved

```sh
node src/cli.mjs ted_compare '{"before":["1-2026","1-2026","2-2026"],"after":["2-2026","3-2026"]}'
```

Using these illustrative IDs, `3-2026` appears for the first time and `2-2026` is in both samples. `1-2026` is missing from the newer sample and repeated once in the old one. Check the full search and original notices before drawing a conclusion.
