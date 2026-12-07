import { useLocation, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layout/MainLayout";
import CommercialLayout from "./layout/CommercialLayout";
import Home from "./pages/Home";
import CommercialLaundry from "./pages/CommercialLaundry";
import ServicePage from "./pages/ServicePage";
import AboutPage from "./pages/AboutPage";
import OffersTermsPage from "./pages/OffersTermsPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import AccountDeletionPage from "./pages/AccountDeletionPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import BlogPage from "./pages/BlogPage";
import BlogPostPage from "./pages/BlogPostPage";
import DryCleanersRajNagarExtension from "./pages/DryCleanersRajNagarExtension";
import BestDryCleanersGhaziabad from "./pages/BestDryCleanersGhaziabad";
import LocationServicePage from "./pages/LocationServicePage";
import OrderTrackingPage from "./pages/OrderTrackingPage";
import NotFound from "./pages/NotFound";
import PageSEO from "./components/PageSEO";
import TrailingSlashRedirect from "./components/TrailingSlashRedirect";
import { SchedulePickupProvider } from "./context/SchedulePickupContext";
import { AppDownloadProvider } from "./context/AppDownloadContext";
import { SERVICE_PAGE_PATHS } from "./data/servicePages";
import { LOCATION_PAGE_PATHS } from "./data/locationPages";
import { URL_REDIRECTS } from "./data/urlRedirects";
import { DRY_CLEANERS_RNE_PATH } from "./data/dryCleanersRajNagarExtension";
import { BEST_DRY_CLEANERS_GHAZIABAD_PATH } from "./data/bestDryCleanersGhaziabad";

function App() {
  const { pathname } = useLocation();

  return (
    <AppDownloadProvider>
      <SchedulePickupProvider>
        <TrailingSlashRedirect />
        <PageSEO pathname={pathname} />
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="offers-terms" element={<OffersTermsPage />} />
            <Route path="privacy" element={<PrivacyPolicyPage />} />
            <Route path="account-deletion" element={<AccountDeletionPage />} />
            <Route path="terms" element={<TermsOfServicePage />} />
            <Route path="order" element={<OrderTrackingPage />} />
            <Route path="order/:accessToken" element={<OrderTrackingPage />} />
            <Route path="invoice/:accessToken" element={<OrderTrackingPage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="blog/:slug" element={<BlogPostPage />} />
            <Route
              path={DRY_CLEANERS_RNE_PATH.slice(1)}
              element={<DryCleanersRajNagarExtension />}
            />
            <Route
              path={BEST_DRY_CLEANERS_GHAZIABAD_PATH.slice(1)}
              element={<BestDryCleanersGhaziabad />}
            />
            {SERVICE_PAGE_PATHS.map((path) => (
              <Route key={path} path={path.slice(1)} element={<ServicePage />} />
            ))}
            {LOCATION_PAGE_PATHS.map((path) => (
              <Route key={path} path={path.slice(1)} element={<LocationServicePage />} />
            ))}
            {Object.entries(URL_REDIRECTS).map(([from, to]) => (
              <Route key={from} path={from} element={<Navigate to={to} replace />} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/commercial-laundry" element={<CommercialLayout />}>
            <Route index element={<CommercialLaundry />} />
          </Route>
        </Routes>
      </SchedulePickupProvider>
    </AppDownloadProvider>
  );
}

export default App;
