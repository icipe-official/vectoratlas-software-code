/**
 * Formats a raw GeoServer layer name/title for display in the species
 * overlays panel, following scientific naming conventions: underscores
 * become spaces, Anopheles layers get the "An." genus abbreviation, and
 * the species epithet is lowercased (the genus keeps its capitalization).
 *
 * GeoServer serves bare epithets (e.g. "Gambiae_complex"), so any name
 * without an existing genus prefix/abbreviation is treated as Anopheles.
 * Names already carrying a genus ("An. gambiae", "Anopheles gambiae",
 * "Ae. albopictus") keep their genus but the epithet is still lowercased.
 */
export const formatSpeciesLayerLabel = (raw: string): string => {
  const cleaned = raw.replace(/_/g, ' ').trim();
  if (!cleaned) return cleaned;

  let genus: string | null = null;
  let epithet = cleaned;

  if (/^anopheles\s/i.test(cleaned)) {
    genus = 'An.';
    epithet = cleaned.replace(/^anopheles\s+/i, '');
  } else if (/^an\s/i.test(cleaned)) {
    genus = 'An.';
    epithet = cleaned.replace(/^an\s+/i, '');
  } else {
    // Existing genus abbreviation, e.g. "An. gambiae" or "Ae. albopictus".
    // A capitalized word without a dot is treated as a bare epithet,
    // since GeoServer serves names like "Gambiae_complex".
    const match = cleaned.match(/^([A-Z][a-z]*\.)\s+(.*)$/);
    if (match) {
      genus = match[1];
      epithet = match[2];
    }
  }

  if (genus) {
    return `${genus} ${epithet.toLowerCase()}`;
  }
  return `An. ${cleaned.toLowerCase()}`;
};
