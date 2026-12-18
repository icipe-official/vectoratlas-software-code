import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useAppSelector } from '../../../state/hooks';
import List from '@mui/material/List';
import { useTheme } from '@mui/material/styles';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { Box } from '@mui/system';
import { Typography, useMediaQuery } from '@mui/material';
import {
  setSelectedIds,
  updateSelectedData,
} from '../../../state/map/mapSlice';
import DetailedData from './detailedData';
import { Button } from '@mui/material';
import EditModal from './EditModal';
import { updatePointData } from '../../../api/api';
import Swal from 'sweetalert2';
import store from '../../../state/store';
import { useRouter } from 'next/router';
import { brand } from '../../organization/organizationUi';

// --- Inline type declaration ---
interface Sample {
  occurrence_n_tot: number;
  sampling_occurrence_1: string;
}

interface RecordedSpecies {
  species: string;
}

interface Reference {
  author: string;
  citation: string;
  year: number;
}

// The map box is 100vh tall and starts at the same top position as the
// drawer, so they end on the same line. Change this one value to adjust.
const DRAWER_HEIGHT = '100%';
const HEADER_HEIGHT = 52;

export default function DataDrawer(): JSX.Element {
  const router = useRouter();
  const theme = useTheme();
  const dispatch = useDispatch();
  const drawerWidth = 370;
  // Phones show the records inside the bottom sheet (DockPanel), which already
  // has its own title bar with minimize and close buttons.
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isEditor = useAppSelector((state) =>
    state.auth.roles.includes('editor')
  );

  const data = useAppSelector((state) => state.map.selectedData);

  const [openModal, setOpenModal] = useState<boolean>(false);
  const [selectedRow, setSelectedRow] = useState('');

  const handleDrawer = () => {
    dispatch(setSelectedIds([]));
  };

  // "2 points from Vector atlas": count plus the organizations of the
  // selected points (up to two names, then "+N").
  const organizationNames = Array.from(
    new Set(
      data
        .map((row) => row.organization?.name)
        .filter((name): name is string => !!name)
    )
  );
  const shownNames = organizationNames.slice(0, 2).join(', ');
  const hiddenNames = organizationNames.length - 2;
  const summaryText = organizationNames.length
    ? `${data.length === 1 ? 'point' : 'points'} from ${shownNames}${
        hiddenNames > 0 ? ` +${hiddenNames}` : ''
      }`
    : data.length === 1
    ? 'point'
    : 'points';

  // const handleEdit = (row: any) => {
  //   setSelectedRow(row);
  //   setOpenModal(true);
  // };

  const handleEdit = (singleRow: any) => {
    // Store the occurrenceId and entityType temporarily
    sessionStorage.setItem(
      'editData',
      JSON.stringify({
        occurrenceId: singleRow.id,
        entityType: 'occurrence', // change this if needed
      })
    );

    // Navigate to the editor page
    router.push('/editPointData');
  };

  const handleUpdate = async (updatedData: any) => {
    console.log('Updated data:', updatedData);
    // TODO: Add Redux dispatch or API call to persist
    const result = await updatePointData(updatedData);
    try {
      const result = await updatePointData(updatedData);

      if (result?.status === 'success') {
        Swal.fire({
          icon: 'success',
          title: 'Update Successful',
          text: 'The occurrence was successfully updated.',
        });

        if (updatedData.id) {
          const updatedList = data.map((item) =>
            item.id === result.occurrence.id ? result.occurrence : item
          );

          dispatch(updateSelectedData(updatedList));
        }
        // Optionally close the modal
        setOpenModal(false);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Update Failed',
          text: 'Something went wrong while updating the occurrence.',
        });
      }
    } catch (error) {
      console.error('Update error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'An error occurred while updating. Please try again.',
      });
    }
  };

  const openedMixin = {
    transition: theme.transitions.create('width', {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
    overflow: 'hidden',
    margin: '0px',
    height: DRAWER_HEIGHT,
    minHeight: 0,
    maxHeight: '100%',
    display: 'flex',
    flexDirection: 'column' as const,
  };

  const drawerHeaderSx = {
    display: 'flex',
    alignItems: 'center',
    gap: 0.5,
    padding: 0,
    pr: 1.5,
    flexShrink: 0,
    height: HEADER_HEIGHT,
    minHeight: HEADER_HEIGHT,
    bgcolor: '#fff',
    borderBottom: `1px solid ${brand.border}`,
  };

  const drawerSx = {
    width: drawerWidth,
    flexShrink: 0,
    boxSizing: 'border-box',
    ...openedMixin,
    '& .MuiDrawer-paper': openedMixin,
  };

  // Phones: full width of the sheet and as tall as the content, so the sheet
  // (not a fixed 100vh drawer) decides the height and scrolls when needed.
  const mobileDrawerSx = {
    ...drawerSx,
    width: '100%',
    height: 'auto',
    '& .MuiDrawer-paper': { ...openedMixin, height: 'auto' },
  };

  // Light grey background so the cards stand out. The thin scrollbar only
  // appears when several records overflow.
  const paperSx = {
    position: 'inherit',
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    minHeight: 0,
    height: isMobile ? 'auto' : '100%',
    maxHeight: '100%',
    bgcolor: '#eef2ef',
    overflow: 'hidden',
  };

  return (
    <>
      <Drawer
        sx={isMobile ? mobileDrawerSx : drawerSx}
        PaperProps={{ sx: paperSx }}
        variant="permanent"
        open
        data-testid="drawer"
      >
        <Box sx={isMobile ? { ...drawerHeaderSx, pl: 1.5 } : drawerHeaderSx}>
          {/* On phones the sheet's own title bar already has a close button */}
          {!isMobile && (
            <IconButton data-testid="drawerToggle" onClick={handleDrawer}>
              <CloseIcon />
            </IconButton>
          )}
          {data.length > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minWidth: 0,
                whiteSpace: 'normal',
              }}
            >
              <Box
                sx={{
                  minWidth: 26,
                  height: 26,
                  px: 0.75,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 13,
                  bgcolor: brand.green,
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {data.length}
              </Box>
              <Typography
                noWrap
                sx={{ fontSize: 14, fontWeight: 600, color: brand.green }}
              >
                {summaryText}
              </Typography>
            </Box>
          )}
        </Box>

        <List
          sx={{
            py: 0,
            flex: 1,
            minHeight: 0,
            overflowY: isMobile ? 'visible' : 'auto',
            overflowX: 'hidden',
            scrollbarWidth: 'thin',
            '&::-webkit-scrollbar': { width: 6 },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: 'rgba(0,0,0,0.25)',
              borderRadius: 3,
            },
          }}
        >
          {data.map((singleRow) => (
            <DetailedData
              key={singleRow.id}
              data={singleRow}
              footer={
                isEditor ? (
                  <Button
                    style={{ backgroundColor: 'green', color: 'white' }}
                    onClick={() => handleEdit(singleRow)}
                  >
                    Edit
                  </Button>
                ) : undefined
              }
            />
          ))}
        </List>
      </Drawer>

      <EditModal
        open={openModal}
        handleClose={() => setOpenModal(false)}
        rowData={selectedRow}
        onUpdate={handleUpdate}
      />
    </>
  );
}
