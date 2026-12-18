import { useState } from 'react';
import { Container, GlobalStyles } from '@mui/material';
import AboutHeader from '../components/about/aboutHeader';
import AboutTeam from '../components/about/aboutTeam';
import AboutContact from '../components/about/aboutContact';
import AboutPartner from '../components/about/aboutPartner';
import SectionPanel from '../components/layout/sectionPanel';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import AboutSidebar from '../components/about/aboutSidebar';
import AboutSwitcher, { AboutView } from '../components/about/aboutSwitcher';
import CastanetContent from '../components/castanet/castanetContent';
import { castanetSidebarItems } from '../components/castanet/castanetSidebarItems';
import { getMessages } from '../utils/localization';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';

// Only the page content fades. The sidebar is outside this so it never flickers.
const fadeIn = {
  animation: 'aboutFade .45s ease',
  '@keyframes aboutFade': {
    from: { opacity: 0, transform: 'translateY(12px)' },
    to: { opacity: 1, transform: 'none' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
};

function About({
  initialView = 'vector-atlas',
}: {
  initialView?: AboutView;
}): JSX.Element {
  const theme = useTheme();
  const isMatch = useMediaQuery(theme.breakpoints.down('sm'));
  const [view, setView] = useState<AboutView>(initialView);

  const t = useTranslations('AboutPage');
  return (
    <div>
      {/* Lift the footer above the fixed sidebar, with a border so it reads as its own band */}
      <GlobalStyles
        styles={{
          footer: {
            position: 'relative',
            zIndex: 1300,
            backgroundColor: '#fff',
            borderTop: '4px solid #0b7a3e',
            boxShadow: '0 -6px 16px rgba(0, 0, 0, 0.12)',
          },
        }}
      />
      <main>
        {/* One sidebar for both views: it stays mounted and only its items change */}
        <AboutSidebar
          items={view === 'castanet' ? castanetSidebarItems : undefined}
        />

        {/* Full-width banner, outside the centred container */}
        <AboutSwitcher view={view} onChange={setView} />

        <Container
          disableGutters
          sx={{
            width: isMatch ? '100%' : 'calc(100% - 120px)',
            maxWidth: 'none',
            marginLeft: isMatch ? 0 : '120px',
            marginRight: 0,
            boxSizing: 'border-box',
            px: { xs: 2, sm: 4, md: 7 },
            pt: { xs: 4, sm: 7 },
            pb: 4,
          }}
        >
          {view === 'vector-atlas' ? (
            <Box key="vector-atlas" sx={fadeIn}>
              <SectionPanel title={t('sectionHeaders.about')}>
                <div id="About">
                  <AboutHeader />
                </div>
              </SectionPanel>
              <SectionPanel title={t('sectionHeaders.team')}>
                <div id="The Team">
                  <AboutTeam />
                </div>
              </SectionPanel>
              <SectionPanel title={t('sectionHeaders.contact')}>
                <div id="Contact Us">
                  <AboutContact />
                </div>
              </SectionPanel>
              <SectionPanel title={t('sectionHeaders.partners')}>
                <div id="Our Partners">
                  <AboutPartner />
                </div>
              </SectionPanel>
            </Box>
          ) : (
            <Box key="castanet" sx={fadeIn}>
              <CastanetContent />
            </Box>
          )}
        </Container>
      </main>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getMessages(context);
}

export default About;
