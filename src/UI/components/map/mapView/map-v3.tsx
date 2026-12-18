import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from 'react';

import OlMap from 'ol/Map';
import View from 'ol/View';
import { transform } from 'ol/proj';
import Box from '@mui/material/Box';
import { Stack, Typography, useMediaQuery } from '@mui/material';
import InsightsIcon from '@mui/icons-material/Insights';
import ListAltIcon from '@mui/icons-material/ListAlt';
import WebGLPointsLayer from 'ol/layer/WebGLPoints';
import VectorSource from 'ol/source/Vector';
import { toast } from 'react-toastify';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import GeoJSON from 'ol/format/GeoJSON';

import 'ol/ol.css';

import { useTranslations } from 'next-intl';

import { useAppDispatch, useAppSelector } from '../../../state/hooks';
import { useSpeciesDb } from '../../shared/useSpeciesDb';
import { useCountryDb } from '../../shared/useCountryDb';
import dynamic from 'next/dynamic';
import {
  setSelectedIds,
  showLayerVisible,
  updateProcessedPoints,
  updateOccurrence,
  filterHandler,
  setSliderDataState,
  setOccurrenceLoading,
  startNewSearch,
  setSpeciesFilterValues,
  setDoiResolved,
} from '../../../state/map/mapSlice';

import { getFullOccurrenceData } from '../../../state/map/actions/getFullOccurrenceData';

import {
  buildBaseMapLayer,
  updateBaseMapStyles,
  updateOverlayLayers,
  updateWMTSLayers,
} from './layerUtils';

import {
  cssColorToVec4,
  getSpeciesStyles,
  GENERIC_GREEN,
  updateSelectionAttributesWebGL,
  setCommonFeatureAttrs,
} from './map-v3.helpers';

import { speciesStyle } from './types';

import DrawerMap from '../layers/drawerMap';
import DataDrawer from '../layers/dataDrawer';
import MapHUD from './MapHUD-v3';
import MapLoader from './maploader';
import MapAttribution from './MapAttribution';
import { fetchOrganizations, Organization } from '../../../api/organizationApi';
import { OverlayPanel } from '../layers/OverlayPanel';
import { TimeSeriesMapSlider } from './DateTimeSlider';
import { registerDownloadHandler } from './downloadImageHandler';
import theme from '../../../styles/theme';
import { VectorAtlasFilters } from '../../../state/state.types';

import {
  MobileDockProvider,
  DOCK_HEIGHT,
} from '../../../components/mobileDock/MobileDockContext';
import DockPanel from '../../../components/mobileDock/DockPanel';
import MobileDock from '../../../components/mobileDock/MobileDock';

// Fallback header height on phones, in CSS pixels. Used only until the real
// navbar height is measured. The map follows the navbar's live height.
const MOBILE_HEADER_HEIGHT = 92;

// Optional fixed map height on phones, e.g. '45vh'.
// null = the map fills all the space between the header and the dock.
const MOBILE_MAP_HEIGHT: string | null = null;

// Stacking order used when the header and dock are hidden on phones.
// It must be higher than the app header so the map covers it.
const MOBILE_FULLSCREEN_Z_INDEX = 1400;

type MapWrapperV3Props = {
  doiResolverId?: string;
};

const normalize = (s: string) => s.trim().toLowerCase();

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

const MapWrapperV3: React.FC<MapWrapperV3Props> = ({ doiResolverId }) => {
  const token = useAppSelector((state) => state.auth.token);
  const dbCountryData = useCountryDb(true, token as string | null);
  const [hoveredSpecies, setHoveredSpecies] = useState<string | null>(null);
  const [showDetected, setShowDetected] = useState(true);
  const [showNotDetected, setShowNotDetected] = useState(true);

  // When a DOI resolver link is active (?doi=<id>), doiResolved is false
  // until the occurrence IDs and filters are applied. While false, the
  // map layers stay invisible and the HUD shows zero counts to prevent
  // a flash of unfiltered data.
  const doiResolved = useAppSelector((s) => s.map.doiResolved);

  const dispatch = useAppDispatch();
  const t = useTranslations('MapPage');
  const speciesRowRefs = React.useRef<Record<string, HTMLDivElement | null>>(
    {}
  );

  // Mobile: HUD and records move into the dock. Desktop: unchanged.
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  /* ---------------- Redux selectors ---------------- */
  const occurrenceData = useAppSelector((s) => s.map.occurrence_data);
  const filters = useAppSelector((s) => s.map.filters);
  const drawerOpen = useAppSelector((s) => s.map.map_drawer.open);
  const selectedIds = useAppSelector((s) => s.map.selectedIds);
  const mapStyles = useAppSelector((s) => s.map.map_styles);
  const mapOverlays = useAppSelector((s) => s.map.map_overlays);
  const fullSpeciesList = useAppSelector((s) => s.map.filterValues.species);
  const wmtsLayers = useAppSelector((s) => s.map.wmtsLayers);
  const preloadingLayers = useAppSelector((s) => s.map.preloadingLayers);
  const areaModeOn = useAppSelector((s) => s.map.areaSelectModeOn);
  const occurrenceStatus = useAppSelector(
    (state) => state.map.occurrence_status
  );

  const [mapReady, setMapReady] = useState(false);
  const masterData = useAppSelector((s) => s.map.master_occurrence_data);
  const featuresInitialized = useRef(false);
  const processedCount = useRef(0);

  const occurrenceLoading = useAppSelector(
    (s) => s.map.occurrenceLoading ?? false
  );

  /* ---------------- derive unique scales ---------------- */
  const overlaysActive = mapOverlays.filter(
    (l) => l.sourceLayer === 'overlays' && l.isVisible === true
  );

  const uniqueScales = overlaysActive
    .map((o) => o.scale as string)
    .filter((s, i, self) => self.indexOf(s) === i);

  /* ---------------- map state ---------------- */
  const [map, setMap] = useState<OlMap | null>(null);
  const [speciesStyles, setSpeciesStyles] = useState<speciesStyle[]>([]);
  const [dbPrimarySpecies, setDbPrimarySpecies] = useState<string[]>([]);
  const mapElement = useRef<HTMLDivElement | null>(null);

  const pointLayerRef = useRef<WebGLPointsLayer<
    VectorSource<Feature<Point>>
  > | null>(null);
  const absenceLayerRef = useRef<WebGLPointsLayer<
    VectorSource<Feature<Point>>
  > | null>(null);
  const hoverPresenceLayerRef = useRef<WebGLPointsLayer<
    VectorSource<Feature<Point>>
  > | null>(null);
  const hoverAbsenceLayerRef = useRef<WebGLPointsLayer<
    VectorSource<Feature<Point>>
  > | null>(null);

  /* ---------------- HUD state ---------------- */
  const [visiblePointCount, setVisiblePointCount] = useState(0);
  const [speciesCounts, setSpeciesCounts] = useState<Record<string, number>>(
    {}
  );
  const [panelOpen, setPanelOpen] = useState(true);
  const [animatedVisibleCount, setAnimatedVisibleCount] = useState(0);

  /* ---------------- data credit (attribution) state ---------------- */
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [visibleOrganizationIds, setVisibleOrganizationIds] = useState<
    string[]
  >([]);

  // Mobile: the Vector Panel stays open until the user removes it from the dock
  const [vectorPanelOpen] = useState(true);

  // Mobile: the Records panel is open whenever a point is selected
  const recordsPanelOpen = selectedIds.length > 0;

  // Mobile: header and dock are shown or hidden together. Tapping an empty
  // spot on the map toggles them, so the map can use the full screen.
  const [chromeVisible, setChromeVisible] = useState(true);
  // Goes up on every point tap, so the Records sheet returns to the front
  const [pointTapCount, setPointTapCount] = useState(0);

  // Real height of the app navbar on this screen, measured live.
  // Falls back to MOBILE_HEADER_HEIGHT until the navbar is found.
  const [headerHeight, setHeaderHeight] = useState(MOBILE_HEADER_HEIGHT);

  useEffect(() => {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    const update = () =>
      setHeaderHeight(Math.round(navbar.getBoundingClientRect().height));

    update();
    const observer = new ResizeObserver(update);
    observer.observe(navbar);
    return () => observer.disconnect();
  }, []);

  /* ---------------- Map tile loading tracking ---------------- */
  const activeTiles = useRef(0);
  const tileErrors = useRef(0);

  const handleTileLoadStart = useCallback(() => {
    if (activeTiles.current === 0) {
      dispatch(setSliderDataState('loading'));
    }
    activeTiles.current++;
  }, [dispatch]);

  const handleTileLoadEnd = useCallback(() => {
    activeTiles.current = Math.max(0, activeTiles.current - 1);
    if (activeTiles.current === 0) {
      if (tileErrors.current > 0) {
        dispatch(setSliderDataState('error'));
        tileErrors.current = 0;
      } else {
        if (map) {
          map.once('rendercomplete', () => {
            if (activeTiles.current === 0) {
              dispatch(setSliderDataState('ready'));
            }
          });
        } else {
          dispatch(setSliderDataState('ready'));
        }
      }
    }
  }, [dispatch, map]);

  const handleTileLoadError = useCallback(() => {
    activeTiles.current = Math.max(0, activeTiles.current - 1);
    tileErrors.current++;
    if (activeTiles.current === 0) {
      dispatch(setSliderDataState('error'));
      tileErrors.current = 0;
    }
  }, [dispatch]);

  /* ---------------- Smooth counter ---------------- */
  useEffect(() => {
    let start = animatedVisibleCount;
    const end = visiblePointCount;

    if (start === end) return;

    const duration = 600;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - (1 - progress) * (1 - progress);
      const nextValue = Math.floor(start + (end - start) * ease);

      setAnimatedVisibleCount(nextValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [visiblePointCount]);

  /* ---------------- Derivations ---------------- */
  const activeSpecies = useMemo(() => {
    if (!selectedIds || selectedIds.length === 0) return null;

    const match = occurrenceData.find((o) =>
      selectedIds.map(String).includes(String(o.id))
    );

    return match && match.species ? normalize(match.species) : null;
  }, [selectedIds, occurrenceData]);

  useEffect(() => {
    if (activeSpecies && speciesRowRefs.current[activeSpecies]) {
      setPanelOpen(true);

      setTimeout(() => {
        speciesRowRefs.current[activeSpecies]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 150);
    }
  }, [activeSpecies]);

  /* ---------------- fetch data ---------------- */
  const [loadedPresenceAbsenceLayers, setLoadedPresenceAbsenceLayers] =
    useState(false);

  useEffect(() => {
    if (occurrenceData.length > 0 && loadedPresenceAbsenceLayers) {
      dispatch(setOccurrenceLoading(false));
    } else {
      dispatch(setOccurrenceLoading(true));
    }
  }, [occurrenceData.length, loadedPresenceAbsenceLayers]);

  useEffect(() => {
    if (!mapReady) return;
    if (occurrenceData.length > 0) return;

    const fetchData = async () => {
      try {
        const response = await fetch(
          '/vector-api/full-occurrence-data/data?ext=json'
        );
        if (
          response.headers.get('X-Occurrence-Data-Refresh') === 'in-progress'
        ) {
          toast.info(
            'Occurrence data is being refreshed in the background — a new version will be ready soon.'
          );
        }
        const data = await response.json();
        const searchID = 'id' + Math.random().toString(16).slice(2);
        dispatch(startNewSearch(searchID));
        dispatch(updateOccurrence({ data, searchID }));
      } catch (error) {
        console.error('Failed to load occurrence data:', error);
      }
    };

    fetchData();
  }, [occurrenceData.length, dispatch, mapReady]);

  //  Presence/absence layers load their GeoJSON straight from the API into the
  //  vector sources (no client-side feature building); data.json above is only
  //  used for the non-geojson vector panel. Here we just wait until both
  //  sources have features, then mark the layers loaded.
  useEffect(() => {
    if (!mapReady || loadedPresenceAbsenceLayers) return;
    const t = setInterval(() => {
      const ps = pointLayerRef.current?.getSource();
      const as = absenceLayerRef.current?.getSource();
      if (
        ps &&
        as &&
        ps.getFeatures().length > 0 &&
        as.getFeatures().length > 0
      ) {
        setLoadedPresenceAbsenceLayers(true);
      }
    }, 500);
    return () => clearInterval(t);
  }, [mapReady, loadedPresenceAbsenceLayers]);

  const previousFilterReference = useRef<VectorAtlasFilters | null>(null);

  // Ref mirror of doiResolved so the GPU filter effect can read the
  // current value without having doiResolved in its dependency array
  // (which would cancel the rAF on every doiResolved change).
  const doiResolvedRef = useRef(doiResolved);
  doiResolvedRef.current = doiResolved;

  const filtersSet = useMemo(() => {
    const hasAnySelectedSpecies = Object.entries(filters)
      .filter(([key]) =>
        ['species', 'primary', 'secondary'].includes(String(key).toLowerCase())
      )
      .some(([_, f]: any) => Array.isArray(f?.value) && f.value.length > 0);

    const {
      country,
      organization,
      binary_presence,
      isAdult,
      isLarval,
      bionomics,
      timeRange,
      season,
      insecticide,
      control,
      abundance_data,
    } = filters;

    return (
      hasAnySelectedSpecies ||
      (country?.value?.length ?? 0) > 0 ||
      (organization?.value?.length ?? 0) > 0 ||
      (binary_presence?.value?.length ?? 0) > 0 ||
      isAdult?.value?.includes(true) ||
      isLarval?.value?.includes(true) ||
      bionomics?.value?.includes(true) ||
      timeRange?.value?.start !== null ||
      timeRange?.value?.end !== null ||
      (season?.value?.length ?? 0) > 0 ||
      (insecticide?.value?.length ?? 0) > 0 ||
      (control?.value?.length ?? 0) > 0 ||
      (abundance_data?.value?.length ?? 0) > 0 ||
      ((filters as any)?.occurrenceIds?.value?.length ?? 0) > 0
    );
  }, [filters]);

  const filterFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const filtersChanged = filters !== previousFilterReference.current;

    if (!filtersChanged) return;
    if (previousFilterReference.current === null && !filtersSet) return;

    const presenceSource = pointLayerRef.current?.getSource();
    const absenceSource = absenceLayerRef.current?.getSource();
    if (!presenceSource || !absenceSource) return;

    if (!loadedPresenceAbsenceLayers) return;

    // Occurrence IDs from DOI resolution are stored as a regular filter
    // (filters.occurrenceIds.value). This makes them part of the same
    // filter cycle — no special-case branches needed.
    const doiOccurrenceIds = (filters as any)?.occurrenceIds?.value;
    const doiIdSet =
      Array.isArray(doiOccurrenceIds) && doiOccurrenceIds.length > 0
        ? new Set(doiOccurrenceIds)
        : null;

    const runGpuFilter = (source: VectorSource<Feature<Point>>) => {
      const features = source.getFeatures();

      const allSelectedSpecies = Object.entries(filters)
        .filter(([key]) =>
          ['species', 'primary', 'secondary'].includes(
            String(key).toLowerCase()
          )
        )
        .flatMap(([_, f]: any) => (Array.isArray(f?.value) ? f.value : []))
        .map((s: string) => String(s).toLowerCase().trim());

      const {
        country,
        organization,
        binary_presence,
        isAdult,
        isLarval,
        bionomics,
        timeRange,
        season,
        insecticide,
        control,
        abundance_data,
      } = filters;

      for (let i = 0; i < features.length; i++) {
        const f = features[i];
        let visible = 1;

        // DOI occurrence ID filter: when active, only points whose id is
        // in the export job's occurrence_ids survive — checked first since
        // it's the cheapest, most restrictive filter.
        if (visible && doiIdSet) {
          const featureId = String(f.getId() ?? f.get('id') ?? '');
          if (!doiIdSet.has(featureId)) {
            visible = 0;
          }
        }

        if (visible && allSelectedSpecies.length > 0) {
          const oSpecies = String(f.get('species') || '')
            .toLowerCase()
            .trim();
          if (!allSelectedSpecies.includes(oSpecies)) {
            visible = 0;
          }
        }

        // Robust Country Filter WITH Alternative Names
        if (visible && country?.value) {
          const featureCountry = String(f.get('country') || '')
            .toLowerCase()
            .trim();

          const countryArray = Array.isArray(country.value)
            ? country.value
            : [country.value];

          const selectedCountriesLower = countryArray.map((c: any) =>
            String(c || '')
              .toLowerCase()
              .trim()
          );

          if (selectedCountriesLower.length > 0) {
            let matchesSelection = false;

            for (const sc of selectedCountriesLower) {
              if (featureCountry === sc) {
                matchesSelection = true;
                break;
              }

              const dbMatch = dbCountryData.find(
                (dbC: any) =>
                  String(dbC.name || '')
                    .toLowerCase()
                    .trim() === sc
              );

              if (dbMatch && Array.isArray(dbMatch.alternative_names)) {
                const alts = dbMatch.alternative_names.map((alt: string) =>
                  String(alt || '')
                    .toLowerCase()
                    .trim()
                );
                if (alts.includes(featureCountry)) {
                  matchesSelection = true;
                  break;
                }
              }
            }

            if (!matchesSelection) {
              visible = 0;
            }
          }
        }

        // Organization filter — matches the organization_id baked into the
        // GeoJSON by the OccurrenceGeoJob
        if (visible && organization?.value) {
          const orgArray = Array.isArray(organization.value)
            ? organization.value
            : [organization.value];
          if (orgArray.length > 0) {
            const featureOrg = String(f.get('organization_id') || '').trim();
            if (!orgArray.map(String).includes(featureOrg)) {
              visible = 0;
            }
          }
        }

        if (visible && binary_presence.value.length > 0) {
          const status = getPresenceStatus(f.get('binary_presence'));
          if (status === 'absence' && !binary_presence.value.includes('False'))
            visible = 0;
          if (status === 'presence' && !binary_presence.value.includes('True'))
            visible = 0;
        }

        if (
          visible &&
          isAdult.value.includes(true) &&
          f.get('has_adult_int') !== 1
        )
          visible = 0;
        if (
          visible &&
          isLarval.value.includes(true) &&
          f.get('has_larval_int') !== 1
        )
          visible = 0;

        if (
          visible &&
          bionomics.value.includes(true) &&
          f.get('has_bionomics_int') !== 1
        )
          visible = 0;

        const year = f.get('year_start_epoch') ?? f.get('year_start');
        if (visible && timeRange.value.start && year < timeRange.value.start)
          visible = 0;
        if (visible && timeRange.value.end && year > timeRange.value.end)
          visible = 0;

        if (visible && season?.value?.length > 0) {
          visible = season.value.includes(f.get('season_val')) ? 1 : 0;
        }

        if (visible && insecticide?.value?.length > 0) {
          visible = insecticide.value.includes(f.get('insecticide')) ? 1 : 0;
        }

        if (visible && control?.value?.length > 0) {
          visible = control.value.includes(f.get('control')) ? 1 : 0;
        }

        if (
          visible &&
          abundance_data.value.includes('True') &&
          f.get('has_abundance_int') !== 1
        )
          visible = 0;

        if (f.get('gpuVisible') !== visible) {
          f.set('gpuVisible', visible);
        }
      }
      source.changed(); // Trigger Redraw
    };

    filterFrameRef.current = requestAnimationFrame(() => {
      runGpuFilter(presenceSource);
      runGpuFilter(absenceSource);
      previousFilterReference.current = filters;

      // If a DOI resolution was pending, mark it as resolved now that
      // the filter has been applied — this makes the map layers visible
      // and the HUD update with the correct counts.
      if (!doiResolvedRef.current) {
        dispatch(setDoiResolved(true));
      }
    });

    return () => {
      if (filterFrameRef.current) {
        cancelAnimationFrame(filterFrameRef.current);
      }
    };
  }, [filters, filtersSet, loadedPresenceAbsenceLayers, dbCountryData]);

  // Enusre absence layer is visible whenever binary_presence is 'false'
  useEffect(() => {
    if (
      !filters.binary_presence.value ||
      filters.binary_presence.value.length === 0
    )
      return;
    if (filters.binary_presence.value.includes('False') && !showNotDetected) {
      setShowNotDetected(true);
    }
  }, [filters]);

  /* ---------------- load organizations that require credit ---------------- */
  useEffect(() => {
    let cancelled = false;
    fetchOrganizations(token ? String(token) : undefined)
      .then((orgs) => {
        if (!cancelled) setOrganizations(orgs);
      })
      .catch((e) => console.error('Failed to load organizations:', e));
    return () => {
      cancelled = true;
    };
  }, [token]);

  /* ---------------- init map ONCE ---------------- */
  useEffect(() => {
    if (!mapElement.current || map) return;

    dispatch(updateProcessedPoints([]));

    const baseLayer = buildBaseMapLayer();
    const styles = getSpeciesStyles(fullSpeciesList);

    setSpeciesStyles(styles);

    // Presence/absence sources load the pre-built GeoJSON directly from the API
    // (files are already EPSG:3857 with all WebGL attributes baked in)
    const geojsonFormat = new GeoJSON<Feature<Point>>({
      dataProjection: 'EPSG:3857',
      featureProjection: 'EPSG:3857',
    });
    const presenceSource = new VectorSource<Feature<Point>>({
      url: '/vector-api/full-occurrence-data/presence?ext=geojson',
      format: geojsonFormat,
    });
    const absenceSource = new VectorSource<Feature<Point>>({
      url: '/vector-api/full-occurrence-data/absence?ext=geojson',
      format: geojsonFormat,
    });
    const hoverPresenceSource = new VectorSource<Feature<Point>>();
    const hoverAbsenceSource = new VectorSource<Feature<Point>>();

    const presenceLayer = new WebGLPointsLayer({
      source: presenceSource,
      style: {
        // ol 10 flat style: circle symbolizer, radius = size / 2
        'circle-radius': [
          '*',
          0.5,
          [
            '*',
            [
              'case',
              ['==', ['get', 'highlight'], 1.5],
              ['*', ['get', 'baseSize'], 1.8],
              ['*', ['get', 'baseSize'], 1.3],
            ],
            ['get', 'gpuVisible'],
          ],
        ],
        'circle-fill-color': [
          'array',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'r'], 1.4],
            ['get', 'r'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'g'], 1.4],
            ['get', 'g'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'b'], 1.4],
            ['get', 'b'],
          ],
          ['get', 'a'],
        ],
        'circle-opacity': [
          '*',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            0.95,
            ['==', ['get', 'highlight'], -1],
            0.18,
            0.95,
          ],
          ['get', 'gpuVisible'],
        ],
      },
    });
    const absenceLayer = new WebGLPointsLayer({
      source: absenceSource,
      style: {
        // ol 10 flat style: 3-point shape symbolizer, radius = size / 2
        'shape-points': 3,
        'shape-radius': [
          '*',
          0.5,
          [
            '*',
            [
              'case',
              ['==', ['get', 'highlight'], 1],
              ['*', ['get', 'baseSize'], 1.8],
              ['*', ['get', 'baseSize'], 1.3],
            ],
            ['get', 'gpuVisible'],
          ],
        ],
        'shape-fill-color': [
          'array',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'r'], 1.1],
            ['get', 'r'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'g'], 1.1],
            ['get', 'g'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'b'], 1.1],
            ['get', 'b'],
          ],
          ['get', 'a'],
        ],
        'shape-opacity': [
          '*',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            0.95,
            ['==', ['get', 'highlight'], -1],
            0.18,
            0.95,
          ],
          ['get', 'gpuVisible'],
        ],
      },
    });
    const hoverPresenceLayer = new WebGLPointsLayer({
      source: hoverPresenceSource,
      style: {
        // ol 10 flat style: circle symbolizer, radius = size / 2
        'circle-radius': [
          '*',
          0.5,
          [
            '*',
            [
              'case',
              ['==', ['get', 'highlight'], 1.5],
              ['*', ['get', 'baseSize'], 1.8],
              ['*', ['get', 'baseSize'], 1.3],
            ],
            ['get', 'gpuVisible'],
          ],
        ],
        'circle-fill-color': [
          'array',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'r'], 1.4],
            ['get', 'r'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'g'], 1.4],
            ['get', 'g'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'b'], 1.4],
            ['get', 'b'],
          ],
          ['get', 'a'],
        ],
        'circle-opacity': [
          '*',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            0.95,
            ['==', ['get', 'highlight'], -1],
            0.18,
            0.95,
          ],
          ['get', 'gpuVisible'],
        ],
      },
    });
    const hoverAbsenceLayer = new WebGLPointsLayer({
      source: hoverAbsenceSource,
      style: {
        // ol 10 flat style: 3-point shape symbolizer, radius = size / 2
        'shape-points': 3,
        'shape-radius': [
          '*',
          0.5,
          [
            '*',
            [
              'case',
              ['==', ['get', 'highlight'], 1],
              ['*', ['get', 'baseSize'], 1.8],
              ['*', ['get', 'baseSize'], 1.3],
            ],
            ['get', 'gpuVisible'],
          ],
        ],
        'shape-fill-color': [
          'array',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'r'], 1.1],
            ['get', 'r'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'g'], 1.1],
            ['get', 'g'],
          ],
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            ['*', ['get', 'b'], 1.1],
            ['get', 'b'],
          ],
          ['get', 'a'],
        ],
        'shape-opacity': [
          '*',
          [
            'case',
            ['==', ['get', 'highlight'], 1],
            0.95,
            ['==', ['get', 'highlight'], -1],
            0.18,
            0.95,
          ],
          ['get', 'gpuVisible'],
        ],
      },
    });

    hoverPresenceLayer.set('hover-layer', true);
    hoverAbsenceLayer.set('hover-layer', true);

    hoverPresenceLayer.setZIndex(110);
    hoverAbsenceLayer.setZIndex(111);
    presenceLayer.setZIndex(100);
    absenceLayer.setZIndex(101);

    pointLayerRef.current = presenceLayer;
    absenceLayerRef.current = absenceLayer;
    hoverPresenceLayerRef.current = hoverPresenceLayer;
    hoverAbsenceLayerRef.current = hoverAbsenceLayer;

    const olMap = new OlMap({
      target: mapElement.current,
      layers: [
        baseLayer,
        presenceLayer,
        absenceLayer,
        hoverPresenceLayer,
        hoverAbsenceLayer,
      ],
      view: new View({
        center: transform([20, -5], 'EPSG:4326', 'EPSG:3857'),
        zoom: 4,
      }),
    });

    setMap(olMap);
    setMapReady(true);

    return () => {
      olMap.setTarget(undefined);
      olMap.dispose();
    };
  }, [dispatch]); // eslint-disable-line

  /* Note on WebGL context loss: recent Chrome/Chromium updates (e.g. Chrome
   * 142 — https://issues.chromium.org/issues/465176577) can drop WebGL
   * contexts under GPU memory pressure. Unlike ol 6, the ol 10 WebGL helper
   * listens for webglcontextlost/webglcontextrestored on each layer canvas
   * and rebuilds its GL state on restore, so recoverable losses self-heal.
   */

  /* ---------------- layer visibility toggles ---------------- */

  useEffect(() => {
    pointLayerRef.current?.setVisible(showDetected);
    hoverPresenceLayerRef.current?.setVisible(showDetected);
  }, [showDetected]);

  useEffect(() => {
    absenceLayerRef.current?.setVisible(showNotDetected);
    hoverAbsenceLayerRef.current?.setVisible(showNotDetected);

    if (showNotDetected) return;

    if (filters.binary_presence.value.includes('False')) {
      dispatch(
        filterHandler({
          filterName: 'binary_presence',
          filterOptions: [],
        })
      );
    }
  }, [showNotDetected]);

  /* ---------------- Database Species Hook ---------------- */
  const dbSpeciesData = useSpeciesDb(true);

  useEffect(() => {
    if (!dbSpeciesData || dbSpeciesData.length === 0) return;
    const uniqueSpeciesNames = Array.from(
      new Set(dbSpeciesData.map((s) => s.species).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

    dispatch(setSpeciesFilterValues(uniqueSpeciesNames));

    const primarySpeciesNames = dbSpeciesData
      .filter((s) => s.category === 'Primary')
      .map((s) => s.species)
      .filter(Boolean);
    setDbPrimarySpecies(primarySpeciesNames);

    const baseStyles = getSpeciesStyles(uniqueSpeciesNames);

    const styles: speciesStyle[] = baseStyles.map((baseStyle) => {
      const dbMatch = dbSpeciesData.find(
        (dbSp) => normalize(dbSp.species) === normalize(baseStyle.species)
      );

      return {
        ...baseStyle,
        color: dbMatch?.color || GENERIC_GREEN,
      };
    });

    setSpeciesStyles(styles);
  }, [dbSpeciesData, dispatch]);

  /* ---------------- Viewport-aware HUD counts from both layers ---------------- */

  useEffect(() => {
    // 1. Abort if the map hasn't finished building yet
    if (!mapReady) return;
    if (!map || !pointLayerRef.current || !absenceLayerRef.current) return;

    const presenceSource = pointLayerRef.current.getSource();
    const absenceSource = absenceLayerRef.current.getSource();

    if (!presenceSource || !absenceSource) return;

    let rafId: number | null = null;

    const updateStats = () => {
      rafId = null;

      const extent = map.getView().calculateExtent(map.getSize());
      const visible = [
        ...presenceSource.getFeaturesInExtent(extent),
        ...absenceSource.getFeaturesInExtent(extent),
      ].filter((f) => f.get('gpuVisible') === 1); // Only count what the GPU is actually showing

      setVisiblePointCount(visible.length);

      const counts: Record<string, number> = {};

      const organizationIds = new Set<string>();

      for (const f of visible) {
        const sp = normalize(String(f.get('species') ?? 'unknown'));
        counts[sp] = (counts[sp] ?? 0) + 1;

        const organizationId = f.get('organization_id');
        if (organizationId) organizationIds.add(String(organizationId));
      }

      setSpeciesCounts(counts);

      // Only update state when the set of credited organizations changed,
      // so panning does not trigger needless re-renders.
      const nextOrganizationIds = Array.from(organizationIds).sort();
      setVisibleOrganizationIds((previous) =>
        previous.join('|') === nextOrganizationIds.join('|')
          ? previous
          : nextOrganizationIds
      );
    };

    const throttled = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateStats);
      }
    };

    map.on('moveend', throttled);
    throttled();

    return () => {
      map.un('moveend', throttled);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [map, occurrenceData, filters, showDetected, showNotDetected, mapReady]);

  /* ---------------- Update selection highlighting in both layers ---------------- */

  useEffect(() => {
    const presenceSource = pointLayerRef.current?.getSource();
    const absenceSource = absenceLayerRef.current?.getSource();

    if (presenceSource) {
      updateSelectionAttributesWebGL(presenceSource, selectedIds);
    }

    if (absenceSource) {
      updateSelectionAttributesWebGL(absenceSource, selectedIds);
    }
  }, [selectedIds]);

  /* ---------------- update overlays & basemap ---------------- */

  useEffect(() => {
    if (!map) return;

    updateBaseMapStyles(mapStyles, mapOverlays, map);
    updateOverlayLayers(mapStyles, mapOverlays, map);
  }, [map, mapStyles, mapOverlays]);

  useEffect(() => {
    if (!map) return;

    const layersWithPreload = wmtsLayers.map((l) => ({
      ...l,
      isPreloading: (preloadingLayers || []).includes(l.name),
    }));

    updateWMTSLayers(layersWithPreload, map, {
      onLoadStart: handleTileLoadStart,
      onLoadEnd: handleTileLoadEnd,
      onLoadError: handleTileLoadError,
    });
  }, [
    map,
    wmtsLayers,
    preloadingLayers,
    handleTileLoadStart,
    handleTileLoadEnd,
    handleTileLoadError,
  ]);

  /* ---------------- click handler ---------------- */

  useEffect(() => {
    if (!map) return;

    const handleClick = (evt: any) => {
      const ids: string[] = [];

      map.forEachFeatureAtPixel(evt.pixel, (feat, layer) => {
        if (layer?.get('occurrence-data') || feat.get('id')) {
          ids.push(String(feat.get('id')));
        }
      });

      if (ids.length) {
        // A point was tapped: select it and show the header and dock
        dispatch(setSelectedIds(ids));
        dispatch(getFullOccurrenceData());
        if (isMobile) {
          setChromeVisible(true);
          // Tells the Records sheet to come back to the front for this tap
          setPointTapCount((n) => n + 1);
          // Keep the tapped point in the visible strip above the sheet
          const size = map.getSize();
          if (size && size[0] > 0 && size[1] > 0) {
            map
              .getView()
              .centerOn(evt.coordinate, size, [size[0] / 2, size[1] * 0.25]);
          }
        }
      } else if (isMobile) {
        // Empty spot tapped: show or hide the header and dock
        setChromeVisible((v) => !v);
      }
    };

    map.on('singleclick', handleClick);

    return () => map.un('singleclick', handleClick);
  }, [map, dispatch, isMobile]);

  /* ---------------- resize on drawer ---------------- */

  useEffect(() => {
    if (!map) return;

    const timer = setTimeout(() => map.updateSize(), 250);

    return () => clearTimeout(timer);
  }, [drawerOpen, selectedIds.length, map]);

  /* ---------------- keep map size in sync with its container ---------------- */
  // On phones the container changes size when the address bar moves, the
  // orientation changes, or the header and dock show and hide. OpenLayers
  // doesn't notice on its own, so we tell it whenever the container's size changes.
  useEffect(() => {
    const el = mapElement.current;
    if (!map || !el) return;

    const observer = new ResizeObserver(() => {
      map.updateSize();
    });
    observer.observe(el);

    // Run once now, in case the size was already set when the map was created
    map.updateSize();

    return () => observer.disconnect();
  }, [map]);

  /* ---------------- DOI filters ---------------- */

  useEffect(() => {
    if (!doiResolverId || occurrenceLoading) return;

    const fetchAndApply = async () => {
      // Mark as unresolved — keeps layers invisible and HUD at zero
      dispatch(setDoiResolved(false));

      try {
        const res = await fetch(`/vector-api/doi/resolver/${doiResolverId}`);

        if (!res.ok) {
          throw new Error(`DOI resolver returned ${res.status}`);
        }

        const data = await res.json();

        // STEP 1: Set occurrence IDs as a regular filter parameter.
        // This makes them part of the same filter cycle — the GPU filter
        // effect reads filters.occurrenceIds.value like any other filter.
        const fetchedOccurrenceIds =
          data?.export_job?.occurrence_ids ??
          data?.exportJob?.occurrence_ids ??
          null;

        if (Array.isArray(fetchedOccurrenceIds)) {
          dispatch(
            filterHandler({
              filterName: 'occurrenceIds',
              filterOptions: fetchedOccurrenceIds.map((id: unknown) =>
                String(id)
              ),
            })
          );
        }

        // STEP 2: Apply the filters from the export job's saved filter state.
        // We use export_job.filtersJson (which preserves the original
        // { value: [...] } structure) instead of meta_data.filters (which
        // flattens arrays into comma-joined strings for human-readable DOI
        // metadata). The filtersJson is what the map's filterHandler expects.
        const fetchedFilters = data?.export_job?.filtersJson;

        if (fetchedFilters) {
          Object.entries(fetchedFilters).forEach(([filterName, filter]) => {
            // filtersJson stores each filter as { value: [...] } — dispatch
            // the inner .value so filterHandler sets it correctly.
            const filterValue =
              filter && typeof filter === 'object' && 'value' in filter
                ? filter.value
                : filter;
            dispatch(
              filterHandler({
                filterName,
                filterOptions: filterValue,
              })
            );
          });
        }

        if (data?.uploaded_model) {
          const name = data.uploaded_model.title.trim().replace(/\s/g, '_');
          dispatch(showLayerVisible(name));
        }

        // Fallback: after dispatching all filters, schedule doiResolved = true
        // on the next animation frame. The GPU filter effect should also set
        // it to true when its rAF fires, but this guarantees the map unblocks
        // even if the GPU effect's rAF is cancelled by a dependency change
        // (e.g. dbCountryData arriving) before it can execute.
        if (
          !Array.isArray(fetchedOccurrenceIds) ||
          fetchedOccurrenceIds.length === 0
        ) {
          // No occurrence IDs — GPU filter has nothing to filter by, so
          // unblock immediately.
          dispatch(setDoiResolved(true));
        } else {
          // Wait two animation frames so the GPU filter effect has a chance
          // to run and set the correct visibility before we unblock the HUD.
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (!doiResolvedRef.current) {
                dispatch(setDoiResolved(true));
              }
            });
          });
        }
      } catch (e) {
        console.error('DOI resolver error', e);
        import('react-toastify').then(({ toast }) => {
          toast.error(t('doiResolveError'), { autoClose: 8000 });
        });
        // On error, mark as resolved so the map shows normally
        dispatch(setDoiResolved(true));
      }
    };

    fetchAndApply();
  }, [doiResolverId, dispatch, occurrenceLoading, t]);

  useEffect(() => {
    const presenceSource = pointLayerRef.current?.getSource();
    const absenceSource = absenceLayerRef.current?.getSource();
    const hoverPresenceSource = hoverPresenceLayerRef.current?.getSource();
    const hoverAbsenceSource = hoverAbsenceLayerRef.current?.getSource();

    if (
      !presenceSource ||
      !absenceSource ||
      !hoverPresenceSource ||
      !hoverAbsenceSource
    )
      return;

    const hovered = hoveredSpecies ? normalize(hoveredSpecies) : null;

    const updateMain = (source?: VectorSource<Feature<Point>> | null) => {
      if (!source) return;

      source.getFeatures().forEach((f) => {
        const species = normalize(String(f.get('species') ?? ''));

        if (!hovered) {
          f.set('highlight', 0);
        } else if (species === hovered) {
          f.set('highlight', 1);
        } else {
          f.set('highlight', -1);
        }
      });

      source.changed();
    };

    updateMain(presenceSource);
    updateMain(absenceSource);

    hoverPresenceSource.clear();
    hoverAbsenceSource.clear();

    if (hovered) {
      const hoveredPresence = showDetected
        ? presenceSource
            .getFeatures()
            .filter(
              (f) => normalize(String(f.get('species') ?? '')) === hovered
            )
        : [];

      const hoveredAbsence = showNotDetected
        ? absenceSource
            .getFeatures()
            .filter(
              (f) => normalize(String(f.get('species') ?? '')) === hovered
            )
        : [];

      hoverPresenceSource.addFeatures(hoveredPresence);
      hoverAbsenceSource.addFeatures(hoveredAbsence);
    }

    hoverPresenceSource.changed();
    hoverAbsenceSource.changed();
  }, [hoveredSpecies, showDetected, showNotDetected]);

  /* Register map download handler */
  useEffect(() => {
    if (!map) return;

    const allSelectedSpecies = Object.entries(filters)
      .filter(([key]) =>
        ['species', 'primary', 'secondary'].includes(String(key).toLowerCase())
      )
      .flatMap(([_, f]: any) => (Array.isArray(f?.value) ? f.value : []));

    const activeWmtsOverlay = wmtsLayers.find(
      (l) => l.isVisible === true
    ) as any;

    const activeSpeciesOverlay = mapOverlays.find(
      (l) => l.sourceLayer === 'overlays' && l.isVisible === true
    ) as any;

    let activeOverlayLabel = '';
    let activeOverlayYear: string | number | null = null;

    const irYearMatch = activeWmtsOverlay?.name?.match(/_ir_(\d{4})/);

    if (activeWmtsOverlay && irYearMatch) {
      activeOverlayYear = irYearMatch[1];
      activeOverlayLabel = `Insecticide: ${activeWmtsOverlay.title}`;
    } else if (activeWmtsOverlay) {
      activeOverlayLabel = `Species Distribution: ${activeWmtsOverlay.title}`;
    } else if (activeSpeciesOverlay) {
      activeOverlayLabel = `Species Distribution: ${
        activeSpeciesOverlay.displayName || activeSpeciesOverlay.name
      }`;
    }

    return registerDownloadHandler(
      map,
      {
        species: { value: allSelectedSpecies },
        overlay: activeOverlayLabel,
        year: activeOverlayYear,
      },
      speciesStyles,
      dbPrimarySpecies,
      dbSpeciesData
    );
  }, [map, filters, speciesStyles, mapOverlays, wmtsLayers, dbPrimarySpecies]);

  /* ---------------- render ---------------- */

  // Shared map-side content, used by both the desktop and mobile layouts
  const hud = (
    <MapHUD
      panelOpen={panelOpen}
      setPanelOpen={setPanelOpen}
      occurrenceLoading={occurrenceLoading}
      visiblePointCount={visiblePointCount}
      speciesCounts={speciesCounts}
      speciesStyles={speciesStyles}
      activeSpecies={activeSpecies}
      hoveredSpecies={hoveredSpecies}
      setHoveredSpecies={setHoveredSpecies}
      selectedIdsLength={selectedIds.length}
      speciesRowRefs={speciesRowRefs}
      normalize={normalize}
      showDetected={showDetected}
      setShowDetected={setShowDetected}
      showNotDetected={showNotDetected}
      setShowNotDetected={setShowNotDetected}
      doiResolved={doiResolved}
    />
  );

  // Mobile, header and dock shown: the map sits between the header and the dock.
  // Mobile, header and dock hidden: the map covers the full screen, above the header.
  // Desktop: normal flow.
  const mobilePositionSx = chromeVisible
    ? {
        top: headerHeight,
        ...(MOBILE_MAP_HEIGHT
          ? { height: MOBILE_MAP_HEIGHT }
          : { bottom: DOCK_HEIGHT }),
      }
    : { top: 0, bottom: 0, zIndex: MOBILE_FULLSCREEN_Z_INDEX };

  const rootSx = isMobile
    ? {
        position: 'fixed' as const,
        left: 0,
        right: 0,
        display: 'flex',
        overflow: 'hidden',
        ...mobilePositionSx,
      }
    : {
        display: 'flex',
        flex: 1,
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        position: 'relative',
        overflow: 'hidden',
      };

  return (
    <MobileDockProvider>
      <Box sx={rootSx}>
        <DrawerMap />

        <Box
          sx={{
            flex: 9.5,
            flexGrow: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/** Floating panels */}
          <Stack
            direction="column"
            spacing={1}
            sx={{
              flex: 1,
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          >
            <Stack
              direction="row"
              justifyContent={'space-between'}
              sx={{ flex: 9, overflow: 'hidden' }}
            >
              <OverlayPanel />
            </Stack>
            <Stack
              direction="row"
              sx={[
                isMobile
                  ? { paddingBottom: '8px', paddingRight: '20px' }
                  : { maxWidth: '85%' },
              ]}
            >
              <div style={{ zIndex: 2, width: '100%' }}>
                <TimeSeriesMapSlider />
              </div>
            </Stack>
          </Stack>

          <Box
            component="main"
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              height: '100%',
              display: 'flex',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              id="mapDiv"
              ref={mapElement}
              style={{
                flex: 1,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                overflow: 'hidden',
              }}
            />

            {/* Inject the Top-Tier UX Loader Here */}
            <MapLoader
              isLoading={occurrenceLoading || (!!doiResolverId && !doiResolved)}
              message={
                !!doiResolverId && !doiResolved ? t('doiResolving') : undefined
              }
            />

            <MapAttribution
              organizations={organizations}
              visibleOrganizationIds={visibleOrganizationIds}
              bottomOffset={isMobile ? 80 : 12}
            />
          </Box>

          {/* Mobile: HUD lives in the dock. Desktop: floating, as before. */}
          {isMobile ? (
            <DockPanel
              id="vector-panel"
              title="Vector Panel"
              icon={InsightsIcon}
              open={vectorPanelOpen}
              maxHeight="55%"
              width="min(88vw, 340px)"
            >
              {hud}
            </DockPanel>
          ) : (
            hud
          )}

          {areaModeOn && (
            <div
              style={{
                position: 'absolute',
                right: 20,
                top: 50,
                zIndex: 10,
                background: '#EBBD40',
                boxShadow: '0 0 10px black',
                padding: '5px 20px',
                color: 'black',
              }}
            >
              <Typography>{t('areaModeOn')}</Typography>
            </div>
          )}
        </Box>

        {/* Mobile: records become a dock panel. Desktop: unchanged. */}
        {isMobile ? (
          <DockPanel
            id="records"
            title="Records"
            icon={ListAltIcon}
            open={recordsPanelOpen}
            maxHeight="45%"
            focusKey={pointTapCount}
            onClose={() => dispatch(setSelectedIds([]))}
          >
            <DataDrawer />
          </DockPanel>
        ) : (
          selectedIds.length > 0 && <DataDrawer />
        )}

        {/* The dock bar goes with the header when the chrome is hidden */}
        {isMobile && chromeVisible && <MobileDock />}
      </Box>
    </MobileDockProvider>
  );
};

export default MapWrapperV3;
