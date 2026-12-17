# Reference Catalogues

Use the catalogue endpoints to retrieve the standardized country and species values supported by `GET /search/occurrence`.

All catalogue endpoints are **public** and do not require authentication.

---

## Country Catalogue

Returns the standardized list of countries used across Vector Atlas. Use these values with the `country` query parameter on `/search/occurrence` (matching is case-insensitive).

### List All Countries

```text
GET /country
```

```bash
curl "https://vectoratlas.icipe.org/vector-api/country"
```

### Get a Single Country by ID

```text
GET /country/{id}
```

```bash
curl "https://vectoratlas.icipe.org/vector-api/country/KENYA"
```

---

## Species Catalogue

Returns the standardized list of mosquito vector species (ordered alphabetically by `name`), including `display_name`, `category`, `color`, and `alternative_names`. Use the `name` field with the `species` query parameter on `/search/occurrence` (matching is case-insensitive).

### List All Species

```text
GET /species
```

```bash
curl "https://vectoratlas.icipe.org/vector-api/species"
```

### Get a Single Species by Name

```text
GET /species/{name}
```

```bash
curl "https://vectoratlas.icipe.org/vector-api/species/arabiensis"
```
```{raw} html
<div class="va-live-example" data-url="https://vectoratlas.icipe.org/vector-api/country" data-limit="3">
  <div class="va-live-example-bar">
    <span class="va-live-badge">Loading live sample...</span>
    <button type="button" class="va-refresh-btn">↻ Refresh</button>
  </div>
  <pre class="va-live-output">[
  { "id": "KENYA", "name": "Kenya" }
]</pre>
</div>
```