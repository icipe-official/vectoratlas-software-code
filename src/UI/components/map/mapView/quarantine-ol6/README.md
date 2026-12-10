# Quarantined ol 6 code

These files depend on the OpenLayers 6 API (nested `symbol` WebGL styles,
`VectorSource<Point>` generics, ol 6 renderer internals) and are incompatible
with OpenLayers 10. They are kept here (renamed to `.quarantined` so tsc/jest
ignore them) for reference during the ol 10 migration of `map-v3.tsx`.

- `map-v2.tsx` / `map-v2.test.tsx` — legacy map wrapper, dead code (only its own test imported it)
- `MapHUD.tsx` — HUD for map-v2
- `pointutilswebgl.ts` — ol 6 WebGL point helpers; the functions still needed by
  map-v3 were ported to `../map-v3.helpers.ts`
