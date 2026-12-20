import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { ShellLayout } from './components/ShellLayout';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReadAnythingPage } from './pages/ReadAnythingPage';
import { LiveCaptionsPage } from './pages/LiveCaptionsPage';
import { ImageUnderstandingPage } from './pages/ImageUnderstandingPage';
import { EasyReadingPage } from './pages/EasyReadingPage';
import { KeyReadingPage } from './pages/KeyReadingPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';
import { PrivacyPage } from './pages/PrivacyPage';

function ActivePage() {
  const { route } = useAccessibility();

  switch (route) {
    case '/dashboard':
      return <DashboardPage />;
    case '/read':
      return <ReadAnythingPage />;
    case '/captions':
      return <LiveCaptionsPage />;
    case '/images':
      return <ImageUnderstandingPage />;
    case '/simplify':
      return <EasyReadingPage />;
    case '/key-reading':
      return <KeyReadingPage />;
    case '/settings':
      return <SettingsPage />;
    case '/about':
      return <AboutPage />;
    case '/privacy':
      return <PrivacyPage />;
    case '/':
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <AccessibilityProvider>
      <ShellLayout>
        <ActivePage />
      </ShellLayout>
    </AccessibilityProvider>
  );
}
