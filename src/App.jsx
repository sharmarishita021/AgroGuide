// import React, { useState, lazy, Suspense } from 'react';
// import { BrowserRouter, Routes, Route } from 'react-router-dom';
// import { ToastProvider } from './context/ToastContext';
// import { AuthProvider } from './context/AuthContext';
// import { MarketplaceProvider } from './context/MarketplaceContext';

// import Navbar from './components/common/Navbar';
// import Footer from './components/common/Footer';
// import ProtectedRoute from './components/common/ProtectedRoute';
// import SellerLoginModal from './components/marketplace/SellerLoginModal';
// import FormValidationTopicModal from './components/common/FormValidationTopicModal';
// import ExpertConsultationModal from './components/common/ExpertConsultationModal';

// import Home from './pages/Home';
// const FarmHealth = lazy(() => import('./pages/FarmHealth'));
// const Schemes = lazy(() => import('./pages/Schemes'));
// const GoGreen = lazy(() => import('./pages/GoGreen'));
// const Marketplace = lazy(() => import('./pages/Marketplace'));
// const Profile = lazy(() => import('./pages/Profile'));
// const Consultation = lazy(() => import('./pages/Consultation'));
// const KisanHub = lazy(() => import('./pages/KisanHub'));
// const FarmServices = lazy(() => import('./pages/FarmServices'));
// const About = lazy(() => import('./pages/About'));
// const NotFound = lazy(() => import('./pages/NotFound'));

// export default function App() {
//   const [isGlobalSellerAuthOpen, setIsGlobalSellerAuthOpen] = useState(false);
//   const [isConsultationModalOpen, setIsConsultationModalOpen] = useState(false);
//   const [isValidationTopicModalOpen, setIsValidationTopicModalOpen] = useState(false);

//   return (
//     <ToastProvider>
//       <AuthProvider>
//         <MarketplaceProvider>
//           <BrowserRouter>
//             <div className="app-layout">
//               {/* Global Navigation Bar */}
//               <Navbar
//                 onOpenSellerAuth={() => setIsGlobalSellerAuthOpen(true)}
//                 onOpenConsultation={() => setIsConsultationModalOpen(true)}
//               />

//               {/* Main Routing View */}
//               <div className="main-content-area">
//                 <Suspense fallback={<div className="container" style={{ padding: '48px 20px', textAlign: 'center' }}>Loading AgroGuide module...</div>}>
//                 <Routes>
//                   <Route
//                     path="/"
//                     element={
//                       <Home
//                         onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                       />
//                     }
//                   />
//                   <Route
//                     path="/farm-health"
//                     element={
//                       <FarmHealth
//                         onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                       />
//                     }
//                   />
//                   {/* Backward-compatible alias for go-green */}
//                   <Route
//                     path="/go-green"
//                     element={
//                       <GoGreen
//                         onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                       />
//                     }
//                   />
//                   <Route path="/schemes" element={<Schemes />} />
//                   <Route path="/marketplace" element={<Marketplace onOpenSellerAuth={() => setIsGlobalSellerAuthOpen(true)} />} />
//                   <Route path="/consultation" element={<Consultation />} />
//                   <Route
//                     path="/consultation/consultant"
//                     element={
//                       <ProtectedRoute
//                         role="consultant"
//                         redirectTo="/profile?role=consultant&redirect=%2Fconsultation%2Fconsultant"
//                       >
//                         <Consultation consultantView />
//                       </ProtectedRoute>
//                     }
//                   />
//                   <Route path="/kisan-hub" element={<KisanHub />} />
//                   <Route path="/services" element={<FarmServices />} />
//                   <Route
//                     path="/services/provider"
//                     element={
//                       <ProtectedRoute
//                         role="service_provider"
//                         redirectTo="/profile?role=service_provider&redirect=%2Fservices%2Fprovider"
//                       >
//                         <FarmServices providerView />
//                       </ProtectedRoute>
//                     }
//                   />
//                   <Route path="/profile" element={<Profile />} />
//                   <Route
//                     path="/about"
//                     element={
//                       <About
//                         onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                         onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
//                       />
//                     }
//                   />
//                   <Route path="*" element={<NotFound />} />
//                 </Routes>
//                 </Suspense>
//               </div>

//               {/* Global Footer */}
//               <Footer
//                 onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                 onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
//               />

//               {/* Global Modals */}
//               <SellerLoginModal
//                 isOpen={isGlobalSellerAuthOpen}
//                 onClose={() => setIsGlobalSellerAuthOpen(false)}
//               />

//               <ExpertConsultationModal
//                 isOpen={isConsultationModalOpen}
//                 onClose={() => setIsConsultationModalOpen(false)}
//               />

//               <FormValidationTopicModal
//                 isOpen={isValidationTopicModalOpen}
//                 onClose={() => setIsValidationTopicModalOpen(false)}
//               />
//             </div>
//           </BrowserRouter>
//         </MarketplaceProvider>
//       </AuthProvider>
//     </ToastProvider>
//   );
// }


// import React, { useState, lazy, Suspense } from 'react';
// import { BrowserRouter, Routes, Route, NavLink, Link, Navigate, Outlet } from 'react-router-dom';

// import { ToastProvider } from './context/ToastContext';
// import { AuthProvider } from './context/AuthContext';
// import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
// import './Marketplace.css';

// import Navbar from './components/common/Navbar';
// import Footer from './components/common/Footer';
// import ProtectedRoute from './components/common/ProtectedRoute';

// import FormValidationTopicModal from './components/common/FormValidationTopicModal';
// import ExpertConsultationModal from './components/common/ExpertConsultationModal';

// import Home from './pages/Home';

// // Existing AgroGuide pages
// const FarmHealth = lazy(() => import('./pages/FarmHealth'));
// const Schemes = lazy(() => import('./pages/Schemes'));
// const GoGreen = lazy(() => import('./pages/GoGreen'));
// const Profile = lazy(() => import('./pages/Profile'));
// const Consultation = lazy(() => import('./pages/Consultation'));
// const KisanHub = lazy(() => import('./pages/KisanHub'));
// const FarmServices = lazy(() => import('./pages/FarmServices'));
// const About = lazy(() => import('./pages/About'));
// const NotFound = lazy(() => import('./pages/NotFound'));

// // Marketplace pages
// const BuyerMarketplace = lazy(() => import('./pages/BuyerMarketplace'));
// const MandiLineGraph = lazy(() => import('./pages/MandiLineGraph'));
// const SellerAuth = lazy(() => import('./pages/SellerAuth'));
// const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
// const ViewSellerPage = lazy(() => import('./pages/ViewSellerPage'));

// // Seller-only guard that uses YOUR marketplace login, not the team's AuthContext
// function SellerOnly({ children }) {
//   const { currentUser } = useMarketplace();
//   if (!currentUser) return <Navigate to="/marketplace/login" replace />;
//   return children;
// }

// // Your marketplace header + notice bar, shown on every /marketplace page
// function MarketplaceLayout() {
//   const { currentUser, logoutUser, notice, setNotice } = useMarketplace();
//   const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

//   return (
//     <div className="marketplace-page">
//       <header className="market-header">
//         <div className="header-inner">
//           <Link to="/marketplace" className="brand-box">
//             <span className="brand-leaf" aria-hidden="true">🌿</span>
//             <div>
//               <span className="brand-title">AgroGuide</span>
//               <span className="brand-sub">Direct Farm Marketplace</span>
//             </div>
//           </Link>

//           <nav className="nav-tabs" aria-label="Marketplace Navigation">
//             <NavLink to="/marketplace" end className={navClass}>Buyer Mode</NavLink>
//             <NavLink to="/marketplace/seller" className={navClass}>
//               Seller Mode {currentUser ? '' : '🔒'}
//             </NavLink>
//             <NavLink to="/marketplace/mandi" className={navClass}>Mandi Prices</NavLink>
//           </nav>

//           <div className="header-right">
//             {currentUser ? (
//               <div className="account-chip">
//                 <span className="user-name-label">{currentUser.name}</span>
//                 <button type="button" className="btn-logout-chip" onClick={logoutUser}>Logout</button>
//               </div>
//             ) : (
//               <Link to="/marketplace/login" className="btn-header-login">Seller Login</Link>
//             )}
//           </div>
//         </div>
//       </header>

//       {notice && (
//         <div className="notice-bar" role="status">
//           <span>{notice}</span>
//           <button type="button" onClick={() => setNotice('')} aria-label="Close">×</button>
//         </div>
//       )}

//       <main className="main-container">
//         <Outlet />
//       </main>
//     </div>
//   );
// }

// export default function App() {
//   const [isGlobalSellerAuthOpen, setIsGlobalSellerAuthOpen] = useState(false);
//   const [isConsultationModalOpen, setIsConsultationModalOpen] = useState(false);
//   const [isValidationTopicModalOpen, setIsValidationTopicModalOpen] = useState(false);

//   return (
//     <ToastProvider>
//       <AuthProvider>
//         <MarketplaceProvider>
//           <BrowserRouter>
//             <div className="app-layout">

//               <Navbar
//                 onOpenSellerAuth={() => { window.location.href = '/marketplace/login'; }}
//                 onOpenConsultation={() => setIsConsultationModalOpen(true)}
//               />

//               <div className="main-content-area">
//                 <Suspense
//                   fallback={
//                     <div className="container" style={{ padding: '48px 20px', textAlign: 'center' }}>
//                       Loading AgroGuide module...
//                     </div>
//                   }
//                 >
//                   <Routes>

//                     {/* Existing AgroGuide routes */}

//                     <Route
//                       path="/"
//                       element={
//                         <Home onOpenConsultation={() => setIsConsultationModalOpen(true)} />
//                       }
//                     />

//                     <Route
//                       path="/farm-health"
//                       element={
//                         <FarmHealth onOpenConsultation={() => setIsConsultationModalOpen(true)} />
//                       }
//                     />

//                     <Route
//                       path="/go-green"
//                       element={
//                         <GoGreen onOpenConsultation={() => setIsConsultationModalOpen(true)} />
//                       }
//                     />

//                     <Route path="/schemes" element={<Schemes />} />

//                     <Route path="/consultation" element={<Consultation />} />

//                     <Route
//                       path="/consultation/consultant"
//                       element={
//                         <ProtectedRoute
//                           role="consultant"
//                           redirectTo="/profile?role=consultant&redirect=%2Fconsultation%2Fconsultant"
//                         >
//                           <Consultation consultantView />
//                         </ProtectedRoute>
//                       }
//                     />

//                     <Route path="/kisan-hub" element={<KisanHub />} />

//                     <Route path="/services" element={<FarmServices />} />

//                     <Route
//                       path="/services/provider"
//                       element={
//                         <ProtectedRoute
//                           role="service_provider"
//                           redirectTo="/profile?role=service_provider&redirect=%2Fservices%2Fprovider"
//                         >
//                           <FarmServices providerView />
//                         </ProtectedRoute>
//                       }
//                     />

//                     <Route path="/profile" element={<Profile />} />

//                     <Route
//                       path="/about"
//                       element={
//                         <About
//                           onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                           onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
//                         />
//                       }
//                     />

//                     {/* Integrated Marketplace routes (your part) */}

//                     <Route path="/marketplace" element={<MarketplaceLayout />}>
//                       <Route index element={<BuyerMarketplace />} />
//                       <Route path="mandi" element={<MandiLineGraph />} />
//                       <Route path="seller-profile/:sellerId" element={<ViewSellerPage />} />
//                       <Route path="login" element={<SellerAuth />} />
//                       <Route
//                         path="seller"
//                         element={
//                           <SellerOnly>
//                             <SellerDashboard />
//                           </SellerOnly>
//                         }
//                       />
//                       <Route path="*" element={<Navigate to="/marketplace" replace />} />
//                     </Route>

//                     <Route path="*" element={<NotFound />} />

//                   </Routes>
//                 </Suspense>
//               </div>

//               <Footer
//                 onOpenConsultation={() => setIsConsultationModalOpen(true)}
//                 onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
//               />

//               {/* Existing global modals */}

//               {/* Team's seller pop-up removed: it used a different login and overwrote your seller.
//                   The navbar "Seller" button now just opens your login page. */}

//               <ExpertConsultationModal
//                 isOpen={isConsultationModalOpen}
//                 onClose={() => setIsConsultationModalOpen(false)}
//               />

//               <FormValidationTopicModal
//                 isOpen={isValidationTopicModalOpen}
//                 onClose={() => setIsValidationTopicModalOpen(false)}
//               />

//             </div>
//           </BrowserRouter>
//         </MarketplaceProvider>
//       </AuthProvider>
//     </ToastProvider>
//   );
// }

import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, Navigate, Outlet } from 'react-router-dom';

import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import './Marketplace.css';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';

import FormValidationTopicModal from './components/common/FormValidationTopicModal';
import ExpertConsultationModal from './components/common/ExpertConsultationModal';

import Home from './pages/Home';

// Existing AgroGuide pages
const FarmHealth = lazy(() => import('./pages/FarmHealth'));
const Schemes = lazy(() => import('./pages/Schemes'));
const GoGreen = lazy(() => import('./pages/GoGreen'));
const Profile = lazy(() => import('./pages/Profile'));
const Consultation = lazy(() => import('./pages/Consultation'));
const KisanHub = lazy(() => import('./pages/KisanHub'));
const FarmServices = lazy(() => import('./pages/FarmServices'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Marketplace pages
const BuyerMarketplace = lazy(() => import('./pages/BuyerMarketplace'));
const MandiLineGraph = lazy(() => import('./pages/MandiLineGraph'));
const SellerAuth = lazy(() => import('./pages/SellerAuth'));
const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
const ViewSellerPage = lazy(() => import('./pages/ViewSellerPage'));

// Crop leaf image analyzer (OpenCV)
const LeafAnalyzer = lazy(() => import('./pages/LeafAnalyzer'));

// Seller-only guard that uses YOUR marketplace login, not the team's AuthContext
function SellerOnly({ children }) {
  const { currentUser } = useMarketplace();
  if (!currentUser) return <Navigate to="/marketplace/login" replace />;
  return children;
}

// Your marketplace header + notice bar, shown on every /marketplace page
function MarketplaceLayout() {
  const { currentUser, logoutUser, notice, setNotice } = useMarketplace();
  const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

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
            <NavLink to="/marketplace" end className={navClass}>Buyer Mode</NavLink>
            <NavLink to="/marketplace/seller" className={navClass}>
              Seller Mode {currentUser ? '' : '🔒'}
            </NavLink>
            <NavLink to="/marketplace/mandi" className={navClass}>Mandi Prices</NavLink>
          </nav>

          <div className="header-right">
            {currentUser ? (
              <div className="account-chip">
                <span className="user-name-label">{currentUser.name}</span>
                <button type="button" className="btn-logout-chip" onClick={logoutUser}>Logout</button>
              </div>
            ) : (
              <Link to="/marketplace/login" className="btn-header-login">Seller Login</Link>
            )}
          </div>
        </div>
      </header>

      {notice && (
        <div className="notice-bar" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Close">×</button>
        </div>
      )}

      <main className="main-container">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  const [isGlobalSellerAuthOpen, setIsGlobalSellerAuthOpen] = useState(false);
  const [isConsultationModalOpen, setIsConsultationModalOpen] = useState(false);
  const [isValidationTopicModalOpen, setIsValidationTopicModalOpen] = useState(false);

  return (
    <ToastProvider>
      <AuthProvider>
        <MarketplaceProvider>
          <BrowserRouter>
            <div className="app-layout">

              <Navbar
                onOpenSellerAuth={() => { window.location.href = '/marketplace/login'; }}
                onOpenConsultation={() => setIsConsultationModalOpen(true)}
              />

              <div className="main-content-area">
                <Suspense
                  fallback={
                    <div className="container" style={{ padding: '48px 20px', textAlign: 'center' }}>
                      Loading AgroGuide module...
                    </div>
                  }
                >
                  <Routes>

                    {/* Existing AgroGuide routes */}

                    <Route
                      path="/"
                      element={
                        <Home onOpenConsultation={() => setIsConsultationModalOpen(true)} />
                      }
                    />

                    <Route
                      path="/farm-health"
                      element={
                        <FarmHealth onOpenConsultation={() => setIsConsultationModalOpen(true)} />
                      }
                    />

                    <Route
                      path="/go-green"
                      element={
                        <GoGreen onOpenConsultation={() => setIsConsultationModalOpen(true)} />
                      }
                    />

                    <Route path="/schemes" element={<Schemes />} />

                    <Route path="/consultation" element={<Consultation />} />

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

                    <Route path="/kisan-hub" element={<KisanHub />} />

                    <Route path="/services" element={<FarmServices />} />

                    <Route
                      path="/services/provider"
                      element={
                        <ProtectedRoute
                          role="service_provider"
                          redirectTo="/profile?role=service_provider&redirect=%2Fservices%2Fprovider"
                        >
                          <FarmServices providerView />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="/profile" element={<Profile />} />

                    <Route
                      path="/about"
                      element={
                        <About
                          onOpenConsultation={() => setIsConsultationModalOpen(true)}
                          onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
                        />
                      }
                    />

                    {/* Crop leaf image analyzer */}

                    <Route path="/leaf-analyzer" element={<LeafAnalyzer />} />

                    {/* Integrated Marketplace routes (your part) */}

                    <Route path="/marketplace" element={<MarketplaceLayout />}>
                      <Route index element={<BuyerMarketplace />} />
                      <Route path="mandi" element={<MandiLineGraph />} />
                      <Route path="seller-profile/:sellerId" element={<ViewSellerPage />} />
                      <Route path="login" element={<SellerAuth />} />
                      <Route
                        path="seller"
                        element={
                          <SellerOnly>
                            <SellerDashboard />
                          </SellerOnly>
                        }
                      />
                      <Route path="*" element={<Navigate to="/marketplace" replace />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />

                  </Routes>
                </Suspense>
              </div>

              <Footer
                onOpenConsultation={() => setIsConsultationModalOpen(true)}
                onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
              />

              {/* Existing global modals */}

              {/* Team's seller pop-up removed: it used a different login and overwrote your seller.
                  The navbar "Seller" button now just opens your login page. */}

              <ExpertConsultationModal
                isOpen={isConsultationModalOpen}
                onClose={() => setIsConsultationModalOpen(false)}
              />

              <FormValidationTopicModal
                isOpen={isValidationTopicModalOpen}
                onClose={() => setIsValidationTopicModalOpen(false)}
              />

            </div>
          </BrowserRouter>
        </MarketplaceProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
