#!/usr/bin/env bash

# ============================================================
# VECTOR ATLAS - WORLD BASEMAP GENERATOR
#
# Sources:
#   Natural Earth 10m:
#       - Countries
#       - Land
#       - Oceans
#       - Rivers and lake centerlines
#
#   Existing:
#       - data/lakes.mbtiles
#
# Final output:
#       data/geojson/world.mbtiles
#
# Final vector layers:
#       countries
#       land
#       oceans
#       rivers_lakes
#       lakes
# ============================================================

set -Eeuo pipefail

# ------------------------------------------------------------
# 1. PATHS
# ------------------------------------------------------------

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

DATA_DIR="$SCRIPT_DIR/data"
GEOJSON_DIR="$DATA_DIR/geojson"

LAKES_SOURCE="$DATA_DIR/lakes.mbtiles"

WORLD_BASE="$GEOJSON_DIR/world-without-lakes.mbtiles"
WORLD_MERGED="$GEOJSON_DIR/world-with-lakes.mbtiles"
WORLD_FINAL="$GEOJSON_DIR/world.mbtiles"

TEMP_MERGED="$GEOJSON_DIR/world-with-lakes.tmp.mbtiles"
TEMP_FINAL="$GEOJSON_DIR/world.tmp.mbtiles"

NATURAL_EARTH_URL="https://naciscdn.org/naturalearth/10m"

mkdir -p "$DATA_DIR" "$GEOJSON_DIR"

# ------------------------------------------------------------
# 2. LOGGING AND ERROR HANDLING
# ------------------------------------------------------------

log() {
    echo
    echo "============================================================"
    echo "$1"
    echo "============================================================"
}

error() {
    echo
    echo "ERROR: $1" >&2
    exit 1
}

trap 'echo "FAILED at line $LINENO. See the error above." >&2' ERR

# ------------------------------------------------------------
# 3. CHECK DEPENDENCIES
# ------------------------------------------------------------

log "CHECKING DEPENDENCIES"

for cmd in wget unzip ogr2ogr tippecanoe tile-join python3; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
        error "Required command not found: $cmd"
    fi

    echo "Available: $cmd"
done

# ------------------------------------------------------------
# 4. VALIDATE EXISTING LAKES MBTILES
# ------------------------------------------------------------

log "VALIDATING EXISTING LAKES MBTILES"

[[ -f "$LAKES_SOURCE" ]] || error \
    "Lakes dataset not found: $LAKES_SOURCE"

python3 - "$LAKES_SOURCE" <<'PY'
import sqlite3
import json
import sys
import os

path = sys.argv[1]

conn = sqlite3.connect(path)

tables = {
    row[0]
    for row in conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
}

if not {"metadata", "tiles"}.issubset(tables):
    raise SystemExit("Invalid lakes MBTiles schema.")

metadata = dict(
    conn.execute("SELECT name, value FROM metadata")
)

tile_count = conn.execute(
    "SELECT COUNT(*) FROM tiles"
).fetchone()[0]

if tile_count == 0:
    raise SystemExit("Lakes MBTiles contains no tiles.")

if "json" not in metadata:
    raise SystemExit("Lakes MBTiles has no vector layer metadata.")

layers = json.loads(metadata["json"]).get("vector_layers", [])

layer_names = {layer["id"] for layer in layers}

if "lakes" not in layer_names:
    raise SystemExit(
        f"Expected layer 'lakes' not found. Found: {layer_names}"
    )

print("Lakes MBTiles is valid.")
print("File size:", round(os.path.getsize(path) / 1024 / 1024, 2), "MB")
print("Tiles:", f"{tile_count:,}")
print("Layers:", sorted(layer_names))
print("Zoom:", metadata.get("minzoom"), "-", metadata.get("maxzoom"))

conn.close()
PY

# ------------------------------------------------------------
# 5. DOWNLOAD NATURAL EARTH DATA
# ------------------------------------------------------------

download_natural_earth() {

    local category="$1"
    local dataset="$2"

    local extract_dir="$DATA_DIR/$dataset"
    local zip_file="$DATA_DIR/$dataset.zip"

    local shapefile="$extract_dir/$dataset.shp"

    local download_url="$NATURAL_EARTH_URL/$category/$dataset.zip"

    log "CHECKING NATURAL EARTH DATA: $dataset"

    if [[ -f "$shapefile" ]]; then
        echo "Already extracted: $shapefile"
        return
    fi

    echo "Downloading: $download_url"

    rm -f "$zip_file"
    mkdir -p "$extract_dir"

    wget \
        --show-progress \
        -O "$zip_file" \
        "$download_url"

    [[ -s "$zip_file" ]] || error \
        "Downloaded ZIP is empty: $zip_file"

    unzip -o "$zip_file" -d "$extract_dir"

    rm -f "$zip_file"

    [[ -f "$shapefile" ]] || error \
        "Shapefile not found after extraction: $shapefile"

    echo "Extracted successfully: $dataset"
}

download_natural_earth \
    cultural \
    ne_10m_admin_0_countries

download_natural_earth \
    physical \
    ne_10m_land

download_natural_earth \
    physical \
    ne_10m_ocean

download_natural_earth \
    physical \
    ne_10m_rivers_lake_centerlines

# ------------------------------------------------------------
# 6. CONVERT SHAPEFILES TO GEOJSON
# ------------------------------------------------------------

convert_to_geojson() {

    local dataset="$1"
    local output_name="$2"

    local input="$DATA_DIR/$dataset/$dataset.shp"
    local output="$GEOJSON_DIR/$output_name.json"
    local temporary="$GEOJSON_DIR/$output_name.tmp.json"

    log "CONVERTING $dataset TO $output_name.json"

    [[ -f "$input" ]] || error \
        "Input shapefile does not exist: $input"

    rm -f "$temporary"

    ogr2ogr \
        -f GeoJSON \
        -t_srs EPSG:4326 \
        "$temporary" \
        "$input"

    [[ -s "$temporary" ]] || error \
        "GeoJSON conversion failed: $temporary"

    mv -f "$temporary" "$output"

    echo "Created: $output"

    ls -lh "$output"
}

convert_to_geojson \
    ne_10m_admin_0_countries \
    countries

convert_to_geojson \
    ne_10m_land \
    land

convert_to_geojson \
    ne_10m_ocean \
    oceans

convert_to_geojson \
    ne_10m_rivers_lake_centerlines \
    rivers_lakes

# ------------------------------------------------------------
# 7. VALIDATE GEOJSON INPUTS
# ------------------------------------------------------------

log "VALIDATING GEOJSON INPUTS"

python3 - "$GEOJSON_DIR" <<'PY'
import json
import os
import sys

directory = sys.argv[1]

files = [
    "countries.json",
    "land.json",
    "oceans.json",
    "rivers_lakes.json"
]

for filename in files:

    path = os.path.join(directory, filename)

    if not os.path.isfile(path):
        raise SystemExit(f"Missing GeoJSON: {path}")

    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    if data.get("type") != "FeatureCollection":
        raise SystemExit(f"Not a FeatureCollection: {filename}")

    features = data.get("features", [])

    if not features:
        raise SystemExit(f"No features found in {filename}")

    print(f"{filename}: {len(features):,} features")

print("\nAll four GeoJSON inputs are valid.")
PY

# ------------------------------------------------------------
# 8. GENERATE WORLD BASEMAP WITHOUT LAKES
# ------------------------------------------------------------

log "GENERATING WORLD BASEMAP WITHOUT LAKES"

rm -f "$WORLD_BASE"

tippecanoe \
    --force \
    --output="$WORLD_BASE" \
    --name="Vector Atlas World Basemap" \
    --description="World basemap generated from Natural Earth" \
    --attribution="Natural Earth" \
    --minimum-zoom=0 \
    --maximum-zoom=8 \
    --no-tile-size-limit \
    --no-feature-limit \
    --named-layer="countries:$GEOJSON_DIR/countries.json" \
    --named-layer="land:$GEOJSON_DIR/land.json" \
    --named-layer="oceans:$GEOJSON_DIR/oceans.json" \
    --named-layer="rivers_lakes:$GEOJSON_DIR/rivers_lakes.json"

[[ -s "$WORLD_BASE" ]] || error \
    "Tippecanoe failed to create the world basemap."

# ------------------------------------------------------------
# 9. VALIDATE WORLD BASEMAP
# ------------------------------------------------------------

log "VALIDATING WORLD BASEMAP"

python3 - "$WORLD_BASE" <<'PY'
import sqlite3
import json
import sys

path = sys.argv[1]

conn = sqlite3.connect(path)

integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]

if integrity != "ok":
    raise SystemExit(f"SQLite integrity check failed: {integrity}")

metadata = dict(
    conn.execute("SELECT name, value FROM metadata")
)

tile_count = conn.execute(
    "SELECT COUNT(*) FROM tiles"
).fetchone()[0]

if tile_count == 0:
    raise SystemExit("World basemap contains no tiles.")

if "json" not in metadata:
    raise SystemExit("World basemap has no vector layer metadata.")

layers = json.loads(metadata["json"]).get("vector_layers", [])

layer_names = {layer["id"] for layer in layers}

expected = {
    "countries",
    "land",
    "oceans",
    "rivers_lakes"
}

missing = expected - layer_names

if missing:
    raise SystemExit(
        f"Missing layers: {sorted(missing)}. Found: {sorted(layer_names)}"
    )

print("World basemap successfully generated.")
print("Tiles:", f"{tile_count:,}")
print("Layers:", sorted(layer_names))
print("Zoom:", metadata.get("minzoom"), "-", metadata.get("maxzoom"))

conn.close()
PY

# ------------------------------------------------------------
# 10. MERGE NATURAL EARTH AND LAKES
# ------------------------------------------------------------

log "MERGING WORLD BASEMAP WITH LAKES"

rm -f "$TEMP_MERGED"

tile-join \
    --force \
    --no-tile-size-limit \
    --output="$TEMP_MERGED" \
    --name="Vector Atlas World Basemap" \
    --description="Complete world basemap including countries, land, oceans, rivers and lakes" \
    --attribution="Natural Earth" \
    "$WORLD_BASE" \
    "$LAKES_SOURCE"

[[ -s "$TEMP_MERGED" ]] || error \
    "tile-join failed to create the merged MBTiles."

# ------------------------------------------------------------
# 11. VALIDATE MERGED MBTILES
# ------------------------------------------------------------

log "VALIDATING MERGED WORLD MBTILES"

python3 - "$TEMP_MERGED" <<'PY'
import sqlite3
import json
import sys

path = sys.argv[1]

conn = sqlite3.connect(path)

integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]

if integrity != "ok":
    raise SystemExit(f"SQLite integrity check failed: {integrity}")

tables = {
    row[0]
    for row in conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
}

if not {"metadata", "tiles"}.issubset(tables):
    raise SystemExit("Merged MBTiles has an invalid schema.")

metadata = dict(
    conn.execute("SELECT name, value FROM metadata")
)

tile_count = conn.execute(
    "SELECT COUNT(*) FROM tiles"
).fetchone()[0]

if tile_count == 0:
    raise SystemExit("Merged MBTiles contains no tiles.")

if "json" not in metadata:
    raise SystemExit("Merged MBTiles has no vector layer metadata.")

layers = json.loads(metadata["json"]).get("vector_layers", [])

layer_names = {layer["id"] for layer in layers}

expected = {
    "countries",
    "land",
    "oceans",
    "rivers_lakes",
    "lakes"
}

missing = expected - layer_names

if missing:
    raise SystemExit(
        f"Missing layers: {sorted(missing)}. Found: {sorted(layer_names)}"
    )

print("\nSUCCESS: All five vector layers are present.")
print("Total tiles:", f"{tile_count:,}")
print("Layers:", sorted(layer_names))
print("Zoom:", metadata.get("minzoom"), "-", metadata.get("maxzoom"))
print("Bounds:", metadata.get("bounds"))

conn.close()
PY

# ------------------------------------------------------------
# 12. CREATE WORLD-WITH-LAKES AND FINAL WORLD MBTILES
# ------------------------------------------------------------

log "CREATING FINAL WORLDMAP FILES"

# Promote validated merged output.
mv -f "$TEMP_MERGED" "$WORLD_MERGED"

# Copy to a temporary final output first.
cp -f "$WORLD_MERGED" "$TEMP_FINAL"

# Validate final copy before replacing world.mbtiles.
python3 - "$TEMP_FINAL" <<'PY'
import sqlite3
import json
import sys

path = sys.argv[1]

conn = sqlite3.connect(path)

metadata = dict(
    conn.execute("SELECT name, value FROM metadata")
)

count = conn.execute(
    "SELECT COUNT(*) FROM tiles"
).fetchone()[0]

layers = json.loads(metadata["json"]).get("vector_layers", [])

expected = {
    "countries",
    "land",
    "oceans",
    "rivers_lakes",
    "lakes"
}

actual = {layer["id"] for layer in layers}

if count == 0:
    raise SystemExit("Final world MBTiles has no tiles.")

if expected - actual:
    raise SystemExit(f"Final output missing layers: {expected - actual}")

integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]

if integrity != "ok":
    raise SystemExit(f"Final SQLite integrity check failed: {integrity}")

print("Final MBTiles copy validated.")
print("Tiles:", f"{count:,}")
print("Layers:", sorted(actual))

conn.close()
PY

# Replace final output only after validation.
mv -f "$TEMP_FINAL" "$WORLD_FINAL"

# ------------------------------------------------------------
# 13. FINAL SUMMARY
# ------------------------------------------------------------

log "WORLD BASEMAP GENERATION COMPLETED"

echo
echo "OUTPUT FILES"
echo "------------------------------------------------------------"

ls -lh \
    "$WORLD_BASE" \
    "$WORLD_MERGED" \
    "$WORLD_FINAL"

echo
echo "FINAL FILE:"
echo "$WORLD_FINAL"

echo
echo "FINAL LAYERS:"
echo "  1. countries"
echo "  2. land"
echo "  3. oceans"
echo "  4. rivers_lakes"
echo "  5. lakes"

echo
echo "============================================================"
echo "SUCCESS: WORLD.MBTILES GENERATED AND VALIDATED"
echo "============================================================"