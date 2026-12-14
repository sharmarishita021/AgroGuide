import { BrowserRouter, Routes, Route, NavLink, Link, Navigate, Outlet } from 'react-router-dom';

import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import './Marketplace.css';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

import Home from './pages/Home';
import FarmHealth from './pages/FarmHealth';
import Schemes from './pages/Schemes';
import GoGreen from './pages/GoGreen';
import Profile from './pages/Profile';
import Consultation from './pages/Consultation';
import FarmHub from './pages/FarmHub';
import About from './pages/About';
import NotFound from './pages/NotFound';
import BuyerMarketplace from './pages/BuyerMarketplace';
import MandiLineGraph from './pages/MandiLineGraph';
import SellerAuth from './pages/SellerAuth';
import SellerDashboard from './pages/SellerDashboard';
import ViewSellerPage from './pages/ViewSellerPage';
import LeafAnalyzer from './pages/LeafAnalyzer';

function MarketplaceLayout() {
  const { currentUser, logoutUser, notice, setNotice } = useMarketplace();

  const navClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link';

  return (
    <div className="marketplace-page">
      <header className="market-header">
        <div className="header-inner">
          <Link to="/marketplace" className="brand-box">
            <span className="brand-leaf" aria-hidden="true">🌿</span>
            <div>
              <span className="brand-title">AgroGuide</span>
              <span className="brand-sub">Direct Farm Marketplace</span>
            </div>
          </Link>

          <nav className="nav-tabs" aria-label="Marketplace Navigation">
            <NavLink to="/marketplace" end className={navClass}>
              Buyer Mode
            </NavLink>

            <NavLink to="/marketplace/seller" className={navClass}>
              Seller Mode {!currentUser && '🔒'}
            </NavLink>

            <NavLink to="/marketplace/mandi" className={navClass}>
              Mandi Prices
            </NavLink>
          </nav>

          <div className="header-right">
            {currentUser ? (
              <div className="account-chip">
                <span className="user-name-label">
                  {currentUser.name}
                </span>

                <button
                  type="button"
                  className="btn-logout-chip"
                  onClick={logoutUser}
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                to="/marketplace/login"
                className="btn-header-login"
              >
                Seller Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {notice && (
        <div className="notice-bar" role="status">
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}

      <main className="main-container">
        <Outlet />
      </main>
    </div>
  );
}

function AppShell() {
  // Seller authentication comes from MarketplaceContext
  const { currentUser } = useMarketplace();

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-content-area">
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/farm-health" element={<FarmHealth />} />
          <Route path="/go-green" element={<GoGreen />} />
          <Route path="/schemes" element={<Schemes />} />
          <Route path="/consultation" element={<Consultation />} />
          <Route path="/kisan-hub" element={<FarmHub />} />
          <Route path="/services" element={<FarmHub />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/leaf-analyzer" element={<LeafAnalyzer />} />
          <Route path="/about" element={<About />} />

          <Route
            path="/consultation/consultant"
            element={
              <ProtectedRoute
                role="consultant"
                redirectTo="/profile?role=consultant&redirect=%2Fconsultation%2Fconsultant"
              >
                <Consultation consultantView />
              </ProtectedRoute>
            }
          />

          <Route
            path="/services/provider"
            element={
              <ProtectedRoute
                role="service_provider"
                redirectTo="/profile?role=service_provider&redirect=%2Fservices%2Fprovider"
              >
                <FarmHub providerView />
              </ProtectedRoute>
            }
          />

          <Route path="/marketplace" element={<MarketplaceLayout />}>
            <Route index element={<BuyerMarketplace />} />

            <Route path="mandi" element={<MandiLineGraph />} />

            <Route
              path="seller-profile/:sellerId"
              element={<ViewSellerPage />}
            />

            <Route path="login" element={<SellerAuth />} />

            <Route
              path="seller"
              element={
                currentUser
                  ? <SellerDashboard />
                  : <Navigate to="/marketplace/login" replace />
              }
            />

            <Route
              path="*"
              element={<Navigate to="/marketplace" replace />}
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MarketplaceProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </MarketplaceProvider>
      </AuthProvider>
    </ToastProvider>
  );
}