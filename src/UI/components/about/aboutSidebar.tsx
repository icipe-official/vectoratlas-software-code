import { ReactNode } from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  Typography,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import InfoIcon from '@mui/icons-material/Info';
import GroupsIcon from '@mui/icons-material/Groups';
import MailIcon from '@mui/icons-material/Mail';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import { Link } from 'react-scroll';

export interface SidebarItem {
  label: string;
  icon: ReactNode;
  to: string;
}

// Shared so the banner can keep its content clear of the sidebar
export const SIDEBAR_WIDTH = 96;

const green = '#2e7d32';

const defaultItems: SidebarItem[] = [
  {
    label: 'About',
    icon: <InfoIcon sx={{ color: green }} fontSize="small" />,
    to: 'About',
  },
  {
    label: 'The Team',
    icon: <GroupsIcon sx={{ color: green }} fontSize="small" />,
    to: 'The Team',
  },
  {
    label: 'Contact',
    icon: <MailIcon sx={{ color: green }} fontSize="small" />,
    to: 'Contact Us',
  },
  {
    label: 'Partners',
    icon: <HandshakeOutlinedIcon sx={{ color: green }} fontSize="small" />,
    to: 'Our Partners',
  },
];

function AboutSidebar({ items = defaultItems }: { items?: SidebarItem[] }) {
  const theme = useTheme();
  const isMatch = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Drawer
      variant="permanent"
      anchor="left"
      PaperProps={{
        sx: {
          // Starts at the very top of the window and runs behind the navbar
          top: 0,
          height: '100vh',
          // Below the navbar (z-index 2) but above the page content and banner
          zIndex: 1,
          width: isMatch ? 50 : SIDEBAR_WIDTH,
          // Solid so the banner behind it does not show through
          bgcolor: '#f5f5f5',
          opacity: 1,
          position: 'fixed',
          borderRight: '1px solid #ddd',
          display: isMatch ? 'none' : 'flex',
          alignItems: 'center',
          px: 1,
          // Keeps the items clear of the navbar they now sit behind
          pt: '107px',
          pb: 3,
          marginLeft: 0,
          left: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
            width: 0,
          },
          '& *::-webkit-scrollbar': {
            display: 'none',
            width: 0,
          },
        },
      }}
    >
      <List
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: 4,
          flexShrink: 0,
          overflow: 'visible',
        }}
      >
        {items.map((item) => (
          <Link
            to={item.to}
            smooth={true}
            duration={500}
            offset={-100}
            key={item.label}
            style={{ textDecoration: 'none', width: '100%' }}
          >
            <ListItem disablePadding sx={{ justifyContent: 'center' }}>
              <ListItemButton
                sx={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  py: 1.5,
                  borderRadius: 1,
                  '& .MuiSvgIcon-root': { fontSize: '1.7rem' },
                  '&:hover': {
                    bgcolor: 'primary.light',
                    borderRadius: 1,
                  },
                }}
              >
                {item.icon}
                {!isMatch && (
                  <Typography
                    variant="caption"
                    sx={{
                      mt: 0.75,
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: green,
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.label}
                  </Typography>
                )}
              </ListItemButton>
            </ListItem>
          </Link>
        ))}
      </List>
    </Drawer>
  );
}

export default AboutSidebar;
