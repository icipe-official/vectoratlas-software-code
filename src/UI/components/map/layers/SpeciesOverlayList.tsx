import React, { useEffect, useState } from 'react';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Checkbox from '@mui/material/Checkbox';
import Collapse from '@mui/material/Collapse';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import LayersIcon from '@mui/icons-material/Layers';

import { useAppDispatch, useAppSelector } from '../../../state/hooks';
import { getWMTSOverlays } from '../../../state/map/actions/getWmtsoverlays';
import { toggleWMTSLayerVisibility } from '../../../state/map/mapSlice';
import { WMTSWorkspacesEnum } from '../../../state/state.types';
import { formatSpeciesLayerLabel } from './speciesLayerLabel';

interface SpeciesOverlayListProps {
  sectionTitle?: string;
  sectionFlag: string;
}

export const SpeciesOverlayList: React.FC<SpeciesOverlayListProps> = ({
  sectionTitle = 'Species Overlays',
  sectionFlag,
}) => {
  const dispatch = useAppDispatch();
  const [sectionOpen, setSectionOpen] = useState(false);

  const WMTS_WORKSPACE = WMTSWorkspacesEnum.SPECIES;

  const drawerOpen = useAppSelector((s) => s.map.map_drawer.open);
  const wmtsLayers = useAppSelector((s) =>
    s.map.wmtsLayers.filter((layer) => layer.workspace === WMTS_WORKSPACE)
  );
  const wmtsStatus = useAppSelector((s) => s.map.wmtsStatus);
  const wmtsWorkspaceLoaded = useAppSelector((s) =>
    s.map.wmtsWorkspaces.includes(WMTS_WORKSPACE)
  );

  // Lazy-load: only fetch when the section is first opened
  useEffect(() => {
    if (sectionOpen && wmtsStatus !== 'loading' && !wmtsWorkspaceLoaded) {
      dispatch(getWMTSOverlays({ workspace: WMTS_WORKSPACE }));
    }
  }, [sectionOpen, wmtsStatus, dispatch]);

  return (
    <>
      {/* ── Section header ── */}
      <ListItemButton
        onClick={() => setSectionOpen((prev) => !prev)}
        data-testid={`${sectionFlag}Toggle`}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>
          <LayersIcon fontSize="small" />
        </ListItemIcon>

        {drawerOpen && (
          <ListItemText
            primary={sectionTitle}
            primaryTypographyProps={{ fontWeight: 600, fontSize: 13 }}
          />
        )}

        {drawerOpen && (sectionOpen ? <ExpandLess /> : <ExpandMore />)}
      </ListItemButton>

      {/* ── Collapsible layer list ── */}
      <Collapse in={sectionOpen && drawerOpen} timeout="auto" unmountOnExit>
        <List disablePadding>
          {/* Loading */}
          {wmtsStatus === 'loading' && (
            <ListItemButton disabled sx={{ pl: 4 }}>
              <CircularProgress size={14} sx={{ mr: 1 }} />
              <ListItemText
                primary="Loading layers…"
                primaryTypographyProps={{ fontSize: 12 }}
              />
            </ListItemButton>
          )}

          {/* Error — click to retry */}
          {wmtsStatus === 'failed' && (
            <ListItemButton
              sx={{ pl: 4 }}
              onClick={() =>
                dispatch(getWMTSOverlays({ workspace: WMTS_WORKSPACE }))
              }
            >
              <ListItemText
                primary="Failed to load — click to retry"
                primaryTypographyProps={{ fontSize: 12, color: 'error.main' }}
              />
            </ListItemButton>
          )}

          {/* Empty */}
          {wmtsStatus === 'succeeded' && wmtsLayers.length === 0 && (
            <ListItemButton disabled sx={{ pl: 4 }}>
              <ListItemText
                primary="No layers found"
                primaryTypographyProps={{ fontSize: 12 }}
                sx={{ color: 'GrayText' }}
              />
            </ListItemButton>
          )}

          {/* Layer rows */}
          {wmtsLayers.map((layer: any) => (
            <Tooltip
              key={layer.name}
              title={layer.abstract ?? layer.name}
              placement="right"
              arrow
            >
              <ListItemButton
                sx={{ pl: 3 }}
                onClick={() => dispatch(toggleWMTSLayerVisibility(layer.name))}
                data-testid={`wmtsLayer_${layer.name}`}
              >
                <Checkbox
                  checked={layer.isVisible}
                  size="small"
                  style={{ width: 10, height: 10 }}
                  data-testid={`${layer.name}Checkbox`}
                />
                <ListItemText
                  primary={formatSpeciesLayerLabel(layer.title || layer.name)}
                  primaryTypographyProps={{
                    fontSize: 12,
                    fontStyle: 'italic',
                    sx: { fontVariant: 'small-caps' },
                  }}
                  sx={{ color: 'GrayText', ml: 1 }}
                />
              </ListItemButton>
            </Tooltip>
          ))}
        </List>
      </Collapse>
    </>
  );
};

export default SpeciesOverlayList;
