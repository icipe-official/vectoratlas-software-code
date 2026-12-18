import { render, screen } from '@testing-library/react';
import { NextIntlProvider } from 'next-intl';
import AboutSidebar from './aboutSidebar';
import enMessages from '../../public/messages/en.json';

const renderSidebar = (props = {}) =>
  render(
    // @ts-ignore
    <NextIntlProvider messages={enMessages} locale="en">
      <AboutSidebar {...props} />
    </NextIntlProvider>
  );

describe('about Sidebar', () => {
  it('shows the default menu items', () => {
    renderSidebar();
    expect(screen.getByText('About')).toBeInTheDocument();
    expect(screen.getByText('The Team')).toBeInTheDocument();
    expect(screen.getByText('Contact')).toBeInTheDocument();
    expect(screen.getByText('Partners')).toBeInTheDocument();
  });

  it('shows custom items when they are passed in', () => {
    renderSidebar({
      items: [{ label: 'Overview', icon: <span />, to: 'castanet-overview' }],
    });
    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.queryByText('The Team')).not.toBeInTheDocument();
  });
});
