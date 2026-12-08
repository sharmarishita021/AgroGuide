import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { MarketplaceProvider } from './context/MarketplaceContext';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import SellerLoginModal from './components/marketplace/SellerLoginModal';
import FormValidationTopicModal from './components/common/FormValidationTopicModal';
import ExpertConsultationModal from './components/common/ExpertConsultationModal';

import Home from './pages/Home';
const FarmHealth = lazy(() => import('./pages/FarmHealth'));
const Schemes = lazy(() => import('./pages/Schemes'));
const GoGreen = lazy(() => import('./pages/GoGreen'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const Profile = lazy(() => import('./pages/Profile'));
const Consultation = lazy(() => import('./pages/Consultation'));
const KisanHub = lazy(() => import('./pages/KisanHub'));
const FarmServices = lazy(() => import('./pages/FarmServices'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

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
              {/* Global Navigation Bar */}
              <Navbar
                onOpenSellerAuth={() => setIsGlobalSellerAuthOpen(true)}
                onOpenConsultation={() => setIsConsultationModalOpen(true)}
              />

              {/* Main Routing View */}
              <div className="main-content-area">
                <Suspense fallback={<div className="container" style={{ padding: '48px 20px', textAlign: 'center' }}>Loading AgroGuide module...</div>}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <Home
                        onOpenConsultation={() => setIsConsultationModalOpen(true)}
                      />
                    }
                  />
                  <Route
                    path="/farm-health"
                    element={
                      <FarmHealth
                        onOpenConsultation={() => setIsConsultationModalOpen(true)}
                      />
                    }
                  />
                  {/* Backward-compatible alias for go-green */}
                  <Route
                    path="/go-green"
                    element={
                      <GoGreen
                        onOpenConsultation={() => setIsConsultationModalOpen(true)}
                      />
                    }
                  />
                  <Route path="/schemes" element={<Schemes />} />
                  <Route path="/marketplace" element={<Marketplace onOpenSellerAuth={() => setIsGlobalSellerAuthOpen(true)} />} />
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
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </div>

              {/* Global Footer */}
              <Footer
                onOpenConsultation={() => setIsConsultationModalOpen(true)}
                onOpenValidationTopic={() => setIsValidationTopicModalOpen(true)}
              />

              {/* Global Modals */}
              <SellerLoginModal
                isOpen={isGlobalSellerAuthOpen}
                onClose={() => setIsGlobalSellerAuthOpen(false)}
              />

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
