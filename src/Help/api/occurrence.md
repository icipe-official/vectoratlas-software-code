# Using the Public API

The Vector Atlas Public API provides programmatic access to approved vector occurrence records and pre-generated full occurrence datasets (JSON and GeoJSON) to support vector-borne disease research and control.

All endpoints listed below are **public** and do not require authentication.

## Base URLs

| Environment | Base URL |
| :--- | :--- |
| **Production** | `https://vectoratlas.icipe.org/vector-api` |
| **Staging / Test** | `https://test.vectoratlas.icipe.org/vector-api` |
| **Local Development** | `http://localhost:3001` |

---

## Occurrence Search

Use the search endpoint to query, filter, and paginate approved occurrence records:

```text
GET /search/occurrence
```

*(The route pattern is `GET /search/{entityType}`; currently only `occurrence` is supported.)*

### Query Parameters

All query parameters are optional and can be combined. Multiple values for list parameters are comma-separated.

| Parameter | Type | Default | Description | Example |
| :--- | :--- | :--- | :--- | :--- |
| `id` | string (UUID) | — | Look up a single occurrence record by UUID. Ignores all other filters and pagination; returns 1 item or `404`. | `000248ab-ce29-4498-bb1a-abe1c3a6c864` |
| `country` | string | — | Comma-separated country names (case-insensitive). See [Country Catalogue](catalogues.md#country-catalogue) for valid values. | `Kenya,Uganda` |
| `species` | string | — | Comma-separated species `name` values (case-insensitive). See [Species Catalogue](catalogues.md#species-catalogue) for valid values. | `arabiensis,gambiae complex` |
| `season` | string | — | Comma-separated season values (`rainy`, `dry`, or `null` for missing season). | `rainy,dry` |
| `insecticide` | string | — | Comma-separated insecticide resistance values (`phenotypic`, `genotypic`, `both`, `none`, or `null`). | `phenotypic,both` |
| `absence` | string | — | Comma-separated binary presence values (`True`, `False`, or `null`, case-insensitive). Maps to `binary_presence`. | `True,False` |
| `abundance` | string | — | Comma-separated abundance data flags (`True`, `False`, or `null`, case-insensitive). | `True` |
| `bionomics` | string | — | Comma-separated boolean values (`true`, `false`, or `null`) for bionomics data presence. | `true` |
| `adult` | string | — | Comma-separated boolean values (`true`, `false`, or `null`) for adult specimen data presence. | `true` |
| `larval` | string | — | Comma-separated boolean values (`true`, `false`, or `null`) for larval specimen data presence. | `false` |
| `timeline` | string | — | Inclusive year range in `YYYY-YYYY` format. | `2010-2020` |
| `take` | integer | `100` | Number of records to return per page (`1` to `5000`). | `100` |
| `skip` | integer | `0` | Number of records to skip (pagination offset, `>= 0`). | `0` |
| `fields` | string | all | Comma-separated list of fields to include (`id` is always returned). Allowed: `id`, `species`, `location`, `binary_presence`, `country`, `year_start`, `is_adult`, `is_larval`, `season_val`, `insecticide`, `control`, `abundance_data`, `bio_data`. | `species,country,year_start` |

---

## How to Manipulate Queries

### 1. Filter by Country and Species

Both `country` and `species` are **case-insensitive** and accept comma-separated values. URL-encode spaces (e.g., `%20`) when species names contain spaces.

```bash
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?country=Kenya,Uganda&species=arabiensis,gambiae%20complex"
```

### 2. Filter by Year Range, Season, and Data Availability

Combine `timeline` with domain filters to narrow down to specific study types—for example, records from 2015–2023 with phenotypic insecticide resistance data and bionomics records:

```bash
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?timeline=2015-2023&insecticide=phenotypic&bionomics=true"
```

To include records where a value is missing, pass `null`:

```bash
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?country=Kenya&season=rainy,null"
```

### 3. Limit Returned Fields (Field Projection)

Use `fields` to reduce response size when you only need a subset of columns. The `id` field is always included automatically.

```bash
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?country=Tanzania&fields=species,country,year_start,location&take=50"
```

### 4. Paginate Through Large Results

Use `take` (page size, max `5000`) and `skip` (offset) together. Check `hasMore` and `total` in the response to know when you have reached the last page.

```bash
# Page 1 (records 1–500)
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?country=Kenya&take=500&skip=0"

# Page 2 (records 501–1000)
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?country=Kenya&take=500&skip=500"
```

### 5. Look Up a Single Record by ID

Pass `id` to fetch one specific occurrence record. All other filter and pagination parameters are ignored when `id` is provided.

```bash
curl "https://vectoratlas.icipe.org/vector-api/search/occurrence?id=0006135e-9e55-4fcc-b124-9646f816412b"
```

---

## Example Response

*Fetched live from `GET /search/occurrence?take=1`.*

```{raw} html
<div class="va-live-example" data-url="https://vectoratlas.icipe.org/vector-api/search/occurrence?take=1">
  <div class="va-live-example-bar">
    <span class="va-live-badge">Loading live sample...</span>
    <button type="button" class="va-refresh-btn">↻ Refresh</button>
  </div>
  <pre class="va-live-output">{
  "items": [
    {
      "id": "0006135e-9e55-4fcc-b124-9646f816412b",
      "species": "arabiensis",
      "location": {
        "type": "Point",
        "coordinates": [-8.385, 36.679]
      },
      "binary_presence": "True",
      "country": "tanzania",
      "year_start": 2015,
      "is_adult": false,
      "is_larval": false,
      "season_val": "",
      "insecticide": "phenotypic",
      "control": "true",
      "abundance_data": "False",
      "bio_data": "False",
      "display_name": "Anopheles arabiensis",
      "category": "Primary",
      "color": "#252676"
    }
  ],
  "total": 40979,
  "hasMore": true
}</pre>
</div>
```

---

## Code Examples

### Python (`requests`)

Paginate through all matching records for a country and species:

```python
import requests

BASE_URL = "https://vectoratlas.icipe.org/vector-api/search/occurrence"
params = {
    "country": "Kenya",
    "species": "arabiensis",
    "timeline": "2010-2023",
    "fields": "species,country,year_start,location",
    "take": 500,
    "skip": 0,
}

all_records = []

while True:
    response = requests.get(BASE_URL, params=params, timeout=30)
    response.raise_for_status()
    data = response.json()

    all_records.extend(data["items"])
    if not data.get("hasMore"):
        break
    params["skip"] += params["take"]

print(f"Fetched {len(all_records)} of {data['total']} records.")
```

### JavaScript (`fetch`)

```javascript
const params = new URLSearchParams({
  country: "Kenya,Uganda",
  species: "arabiensis",
  take: "50",
  skip: "0",
});

const res = await fetch(
  `https://vectoratlas.icipe.org/vector-api/search/occurrence?${params}`
);
if (!res.ok) throw new Error(`HTTP ${res.status}`);

const { items, total, hasMore } = await res.json();
console.log(`Loaded ${items.length} of ${total} records (hasMore: ${hasMore})`);
```

---

## Full Occurrence Data

For bulk downloads or map rendering, pre-generated full occurrence payloads (JSON and GeoJSON) are generated on demand, cached, and automatically regenerated whenever an approved dataset is added/removed or species/country metadata changes.

### Check Generation Status

```text
GET /full-occurrence-data/status
```

```bash
curl "https://vectoratlas.icipe.org/vector-api/full-occurrence-data/status"
```

### Download a Pre-Generated Payload

```text
GET /full-occurrence-data/{file_name}
```

Replace `{file_name}` with the dataset filename returned by the status endpoint (and append `?ext=...` if specifying the format extension).

```bash
curl -o full_occurrence.json \
  "https://vectoratlas.icipe.org/vector-api/full-occurrence-data/{file_name}"
```

---

## Support & License

- **Contact:** [vectoratlas@icipe.org](mailto:vectoratlas@icipe.org)
- **Website:** [https://vectoratlas.icipe.org](https://vectoratlas.icipe.org)
- **License:** MIT