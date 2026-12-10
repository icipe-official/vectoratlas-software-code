/**
 * Helpers used by map-v3.tsx, ported from pointutilswebgl.ts (quarantined,
 * ol 6 only) to OpenLayers 10 types.
 *
 * The occurrence GeoJSON served by the API already carries the WebGL
 * attributes baked in (r/g/b/a/baseSize/gpuVisible/highlight), so these
 * helpers only compute legend colors and selection attributes.
 */
import { Vector as VectorSource } from 'ol/source';
import Feature from 'ol/Feature';
import { Point } from 'ol/geom';
import { speciesStyle } from './types';

/**
 * Convert CSS hex/rgb/rgba to numeric vec4 [r,g,b,a] in 0–1 range
 */
export const cssColorToVec4 = (
  color: string
): [number, number, number, number] => {
  let r = 0,
    g = 0,
    b = 0,
    a = 1;

  if (!color) return [0, 0.5, 0.2, 1];
  color = color.trim();

  if (color.startsWith('#')) {
    const hex = color.slice(1);
    if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    } else if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    }
  } else {
    const m = color.match(/[\d.]+/g);
    if (m && m.length >= 3) {
      r = Number(m[0]);
      g = Number(m[1]);
      b = Number(m[2]);
      if (m.length >= 4) a = Number(m[3]);
    }
  }

  return [r / 255, g / 255, b / 255, a];
};

export const GENERIC_GREEN = '#038543';

const getPresenceStatus = (
  value: unknown
): 'presence' | 'absence' | 'unknown' => {
  const v = String(value ?? '')
    .toLowerCase()
    .trim();

  if (v === '1' || v === 'true' || v === 'presence' || v === 'present') {
    return 'presence';
  }

  if (v === '0' || v === 'false' || v === 'absence' || v === 'absent') {
    return 'absence';
  }

  return 'unknown';
};

const getFeatureColor = (
  species: string,
  speciesColorMap: Map<string, [number, number, number, number]>
): [number, number, number, number] => {
  const normalizedSpecies = String(species || '')
    .toLowerCase()
    .trim();

  if (speciesColorMap.has(normalizedSpecies)) {
    return speciesColorMap.get(normalizedSpecies)!;
  }

  let matchedColor: [number, number, number, number] | null = null;

  Array.from(speciesColorMap.entries()).forEach(([key, val]) => {
    if (
      !matchedColor &&
      (normalizedSpecies.includes(key) || key.includes(normalizedSpecies))
    ) {
      matchedColor = val;
    }
  });

  if (matchedColor) {
    return matchedColor;
  }

  return cssColorToVec4(GENERIC_GREEN);
};

export const setCommonFeatureAttrs = (
  f: Feature<Point>,
  speciesColorMap: Map<string, [number, number, number, number]>,
  idProperty = 'id',
  baseSize = 9
) => {
  const species = String(f.get('species') ?? '');
  const binaryPresence = f.get('binary_presence');
  const presenceStatus = getPresenceStatus(binaryPresence);
  const [r, g, b, a] = getFeatureColor(species, speciesColorMap);

  f.set('r', r);
  f.set('g', g);
  f.set('b', b);
  f.set('a', a);
  f.set('baseSize', baseSize);
  f.set('selected', 0);
  f.set('highlight', 0);
  f.set('presenceStatus', presenceStatus);
  f.set('isPresence', presenceStatus === 'presence' ? 1 : 0);
  f.set('isAbsence', presenceStatus === 'absence' ? 1 : 0);
  f.set('zBoost', 0);
  f.set('gpuVisible', 1);
  f.set('country', String(f.get('country') || '').toLowerCase());
  f.set('year', f.get('year_start'));

  f.set('is_adult', f.get('is_adult') ? 1 : 0);
  f.set('is_larval', f.get('is_larval') ? 1 : 0);
  f.set('season_val', f.get('season_val') || '');
  f.set('insecticide', f.get('insecticide') || '');
  f.set('control', f.get('control') || '');

  const bionomics = f.get('bionomics');

  f.set('has_bionomics', bionomics ? 1 : 0);

  f.set('season_val', bionomics?.season_calc || bionomics?.season_given || '');

  if (!f.get(idProperty) && f.getId()) {
    f.set(idProperty, f.getId());
  }
};

export const getSpeciesStyles = (speciesList: string[]): speciesStyle[] => {
  return speciesList.map((species) => {
    return {
      species,
      color: GENERIC_GREEN, // overwritten by map-v3 with live DB data
      defaultStyle: null as any,
      selectedStyle: null as any,
    };
  });
};

/**
 * Update selection attributes for presence/absence layers
 */
export const updateSelectionAttributesWebGL = (
  source: VectorSource<Feature<Point>>,
  selectedIds: string[],
  idProperty = 'id'
) => {
  if (!source) return;

  const idSet = new Set(selectedIds.map(String));

  source.getFeatures().forEach((f) => {
    const fid = String(f.get(idProperty) ?? f.getId() ?? '');
    f.set('selected', idSet.has(fid) ? 1 : 0);
  });

  source.changed();
};
