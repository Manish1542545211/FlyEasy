import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import PreferencesModal from '../components/PreferencesModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useUi } from '../context/UiContext.jsx';

/**
 * Persistent application shell: `.app-wrapper` > header / main / footer, plus the
 * globally-mounted modal + confirm dialog. The DOM nesting is identical to the
 * original bootstrap so the existing CSS grid/flex rules apply unchanged.
 */
export function AppLayout() {
  const location = useLocation();
  const { preferencesModalOpen, closePreferencesModal } = useUi();

  // Behaviour parity: the legacy router scrolled to the top on every route
  // change, including browser back/forward.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  return (
    <div className="app-wrapper">
      <Header />
      <main className="main-content" id="main-content">
        <Outlet />
      </main>
      <Footer />
      <PreferencesModal open={preferencesModalOpen} onClose={closePreferencesModal} />
      <ConfirmDialog />
    </div>
  );
}

export default AppLayout;
