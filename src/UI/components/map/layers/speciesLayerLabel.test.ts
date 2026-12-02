import { formatSpeciesLayerLabel } from './speciesLayerLabel';

describe('formatSpeciesLayerLabel', () => {
  it('prefixes Anopheles layers with the An. genus abbreviation', () => {
    expect(formatSpeciesLayerLabel('an_gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles_gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles gambiae complex')).toBe(
      'An. gambiae complex'
    );
  });

  it('does not double-prefix an existing An. abbreviation', () => {
    expect(formatSpeciesLayerLabel('An. gambiae')).toBe('An. gambiae');
  });

  it('leaves non-Anopheles names cleaned but without the An. prefix', () => {
    expect(formatSpeciesLayerLabel('aedes_albopictus')).toBe('aedes albopictus');
  });
});
