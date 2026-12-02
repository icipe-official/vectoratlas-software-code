/**
 * Formats a raw GeoServer layer name/title for display in the species
 * overlays panel, following scientific naming conventions: underscores
 * become spaces and the label is shown with the "An." genus abbreviation.
 *
 * GeoServer serves bare species epithets (e.g. "gambiae_complex"), so any
 * name without an existing genus prefix/abbreviation is treated as
 * Anopheles and prefixed with "An.". Names already carrying a genus
 * ("An. gambiae", "Anopheles gambiae", "Ae. albopictus") are normalized
 * but never double-prefixed.
 */
export const formatSpeciesLayerLabel = (raw: string): string => {
  const cleaned = raw.replace(/_/g, ' ').trim();
  if (!cleaned) return cleaned;
  if (/^anopheles\s/i.test(cleaned)) {
    return cleaned.replace(/^anopheles\s+/i, 'An. ');
  }
  if (/^an\s/i.test(cleaned)) {
    return cleaned.replace(/^an\s+/i, 'An. ');
  }
  // Already genus-prefixed, e.g. "An. gambiae" or "Ae. albopictus"
  if (/^[A-Z][a-z]*\.?\s/.test(cleaned)) {
    return cleaned;
  }
  return `An. ${cleaned}`;
};
