import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AnalyticsInit from './components/AnalyticsInit';
import AppLayout from './components/AppLayout';
import SplashScreen from './components/SplashScreen';
import { TooltipProvider } from './components/ui/tooltip';
import DesignSystem from './pages/DesignSystem';
import History from './pages/History';
import Home from './pages/Home';
import Onboarding from './pages/Onboarding';
import PrototypeRedirect from './pages/PrototypeRedirect';
import Settings from './pages/Settings';
import { PROTOTYPE_PATH } from './constants/prototype';
import { useTheme } from './hooks/useTheme';
import { clearBootBackground, markSplashShown, shouldShowSplash } from './lib/splash';
import { useProfileStore } from './store/profileStore';

/** 온보딩을 마치지 않았으면 온보딩으로 보낸다. */
function RequireOnboarding() {
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  return hasOnboarded ? <Outlet /> : <Navigate to="/onboarding" replace />;
}

/** 이미 온보딩을 마쳤다면 홈으로 보낸다. */
function OnboardingOnly() {
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  return hasOnboarded ? <Navigate to="/" replace /> : <Onboarding />;
}

/** 처음 열 때 스플래시를 덮을지 정한다. 바로 이동하는 중간 링크에서는 덮지 않는다. */
function shouldCoverWithSplash(): boolean {
  return window.location.pathname !== PROTOTYPE_PATH && shouldShowSplash();
}

/** 앱 라우팅: 온보딩 / 홈 / 설정 / 히스토리 (처음 열 때는 스플래시를 위에 덮는다) */
export default function App() {
  useTheme();
  const [isSplashVisible, setIsSplashVisible] = useState(shouldCoverWithSplash);
  const handleSplashFinish = useCallback(() => {
    markSplashShown();
    clearBootBackground();
    setIsSplashVisible(false);
  }, []);

  return (
    <TooltipProvider>
      {isSplashVisible && <SplashScreen onFinish={handleSplashFinish} />}
      <BrowserRouter>
        <AnalyticsInit />
        <Routes>
          <Route path="/design-system" element={<DesignSystem />} />
          <Route path={PROTOTYPE_PATH} element={<PrototypeRedirect />} />
          <Route path="/onboarding" element={<OnboardingOnly />} />
          <Route element={<RequireOnboarding />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/history" element={<History />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  );
}
