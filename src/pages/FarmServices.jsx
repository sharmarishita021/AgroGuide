import React, { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './FarmServices.css';
import {
  FARM_SERVICE_PROVIDERS,
  SERVICE_CATEGORIES,
  SESSION_SLOTS
} from '../data/farmServicesData';
import { calculateSessionQuote, rankServiceProviders } from '../utils/servicePricing';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';

export default function FarmServices({ providerView = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    serviceBookings,
    addServiceBooking,
    customServiceProviders,
    addServiceProvider
  } = useAuth();
  const { buyerLocation } = useMarketplace();
  const { showToast } = useToast();

  const initialState = location.state || {};
  const activeDistrict =
    initialState.district || currentUser?.district || buyerLocation?.districtName || 'Ludhiana';

  // 'book' | 'providers' | 'onboard'
  const [activeTab, setActiveTab] = useState(providerView ? 'onboard' : 'book');
  const [authErrorMsg, setAuthErrorMsg] = useState(null);

  // Booking & Session Matching controls
  const [category, setCategory] = useState(initialState.category || 'All Services');
  const [implementFilter, setImplementFilter] = useState(initialState.implement || '');
  const [date, setDate] = useState('2026-11-06');
  const [slotId, setSlotId] = useState('morning');
  const [acres, setAcres] = useState(
    initialState.acres || currentUser?.landArea || currentUser?.landSize || '10'
  );
  const [withDriver, setWithDriver] = useState(true);
  const [breakdownTarget, setBreakdownTarget] = useState(null);
  const [bookingTarget, setBookingTarget] = useState(null);
  const [bookingNotes, setBookingNotes] = useState('');

  // Provider Directory filter
  const [dirCategory, setDirCategory] = useState('All Services');

  // Provider Onboarding form
  const [providerForm, setProviderForm] = useState({
    name: '',
    category: 'Tractors',
    implementsText: 'Happy Seeder, Rotavator',
    district: activeDistrict,
    distanceKm: '8',
    baseRatePerAcre: '1350',
    operatorChargePerSession: '550',
    supportsSelfDrive: true
  });

  const allProviders = useMemo(
    () => [...customServiceProviders, ...FARM_SERVICE_PROVIDERS],
    [customServiceProviders]
  );

  const rankedProviders = useMemo(
    () =>
      rankServiceProviders({
        category,
        implement: implementFilter,
        slotId,
        acres,
        withDriver,
        extraProviders: customServiceProviders
      }),
    [category, implementFilter, slotId, acres, withDriver, customServiceProviders]
  );

  const directoryProviders = useMemo(() => {
    return allProviders.filter(
      (p) => dirCategory === 'All Services' || p.category === dirCategory
    );
  }, [allProviders, dirCategory]);

  const handleConfirmBooking = (e) => {
    e.preventDefault();
    if (!bookingTarget) return;
    const computedQuote =
      bookingTarget.quote ||
      calculateSessionQuote(bookingTarget, { slotId, acres, withDriver });

    addServiceBooking({
      providerName: bookingTarget.name,
      category: bookingTarget.category,
      implement: implementFilter || bookingTarget.implements[0],
      district: activeDistrict,
      date,
      slotLabel: computedQuote.slotLabel,
      acres: Number(acres),
      driverMode: withDriver ? 'With Operator / Driver' : 'Self-Drive (No Driver)',
      totalCost: computedQuote.totalCost,
      notes: bookingNotes.trim()
    });
    showToast(`Session confirmed with ${bookingTarget.name} for ${date}.`, 'success');
    setBookingTarget(null);
    setBookingNotes('');
  };

  const handleOnboardProvider = (e) => {
    e.preventDefault();
    const hasProviderRole =
      currentUser &&
      (currentUser.roles?.includes('service_provider') || currentUser.role === 'service_provider');
    if (!hasProviderRole) {
      setAuthErrorMsg('Access Denied: Only authorized Service Providers can list a fleet or crew.');
      return;
    }
    if (!providerForm.name.trim()) {
      showToast('Enter a provider or CHC fleet name.', 'warning');
      return;
    }

    const implementsList = providerForm.implementsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    addServiceProvider({
      name: providerForm.name.trim(),
      ownerName: currentUser?.name || 'Local Owner',
      category: providerForm.category,
      implements: implementsList.length > 0 ? implementsList : ['Tractor Only'],
      district: providerForm.district.trim() || activeDistrict,
      distanceKm: Math.max(1, Number(providerForm.distanceKm) || 8),
      baseRatePerAcre: Math.max(300, Number(providerForm.baseRatePerAcre) || 1200),
      operatorChargePerSession: Math.max(0, Number(providerForm.operatorChargePerSession) || 0),
      supportsSelfDrive: Boolean(providerForm.supportsSelfDrive),
      fuelRatePerKm: 20,
      subsidyDiscount: 200,
      etaMinutes: 40
    });

    showToast(`Listed "${providerForm.name.trim()}" in Service Providers & Session Matcher!`, 'success');
    setProviderForm({
      name: '',
      category: 'Tractors',
      implementsText: 'Happy Seeder, Rotavator',
      district: activeDistrict,
      distanceKm: '8',
      baseRatePerAcre: '1350',
      operatorChargePerSession: '550',
      supportsSelfDrive: true
    });
    setActiveTab('providers');
  };

  const openBookingModal = (prov, customQuote = null) => {
    if (!currentUser) {
      navigate('/profile?role=kisan&redirect=%2Fservices');
      return;
    }
    const roles = currentUser.roles || [currentUser.role];
    if (!roles.includes('kisan') && !roles.includes('seller') && !roles.includes('service_provider')) {
      setAuthErrorMsg('Access Denied: Please register as a Kisan or Seller in your Profile to book farm machinery.');
      return;
    }
    setBookingTarget(customQuote ? { ...prov, quote: customQuote } : prov);
  };

  const openOnboardTab = () => {
    if (!currentUser) {
      navigate('/profile?role=service_provider&redirect=%2Fservices%2Fprovider');
      return;
    }
    const hasProviderRole =
      currentUser.roles?.includes('service_provider') || currentUser.role === 'service_provider';
    if (!hasProviderRole) {
      setAuthErrorMsg('Access Denied: Register as a Service Provider (CHC / Tractor Owner) in your Profile first.');
      return;
    }
    setActiveTab('onboard');
  };

  return (
    <main className="farm-services-page container">
      <header className="fs-hero">
        <span className="fs-eyebrow">CUSTOM HIRING CENTRE &amp; CREW BOOKING</span>
        <h1>Farm Services, Tractors &amp; Service Providers</h1>
        <p>
          Book 45–65 HP tractors (with or without driver), land prep implements, balers, and skilled labour crews. Compare session-based best prices or browse CHC hubs in <strong>{activeDistrict}</strong>.
        </p>

        {initialState.fromPlan && (
          <div className="fs-prefill-banner">
            Pre-filled from Field Hub Plan: <strong>{initialState.fromPlan}</strong>
            {initialState.implement ? ` • Implement: ${initialState.implement}` : ''}
          </div>
        )}

        <div className="fs-hero-tabs" role="tablist" aria-label="Farm Services Views">
          <button
            type="button"
            className={`fs-hero-tab ${activeTab === 'book' ? 'active' : ''}`}
            onClick={() => setActiveTab('book')}
          >
            Book Machinery &amp; Labour
          </button>
          <button
            type="button"
            className={`fs-hero-tab ${activeTab === 'providers' ? 'active' : ''}`}
            onClick={() => setActiveTab('providers')}
          >
            Service Providers ({allProviders.length})
          </button>
          <button
            type="button"
            className={`fs-hero-tab ${activeTab === 'onboard' ? 'active' : ''}`}
            onClick={openOnboardTab}
          >
            List Your Fleet / Crew
          </button>
        </div>
      </header>

      {/* TAB 1: BOOK MACHINERY & LABOUR (SESSION BEST-PRICE MATCHING) */}
      {activeTab === 'book' && (
        <>
          <section className="fs-controls-card">
            <div className="fs-category-pills" role="tablist" aria-label="Service Categories">
              {SERVICE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`fs-cat-btn ${category === cat ? 'active' : ''}`}
                  onClick={() => {
                    setCategory(cat);
                    setImplementFilter('');
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="fs-session-grid">
              <label>
                Service Date
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>

              <label>
                Session Slot
                <select value={slotId} onChange={(e) => setSlotId(e.target.value)}>
                  {SESSION_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Parcel Area (Acres)
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={acres}
                  onChange={(e) => setAcres(e.target.value)}
                />
              </label>

              <label>
                Implement / Crew Focus
                <input
                  type="text"
                  placeholder="e.g. Happy Seeder, Baler, Rotavator..."
                  value={implementFilter}
                  onChange={(e) => setImplementFilter(e.target.value)}
                />
              </label>

              <div className="fs-driver-toggle-wrap">
                <span className="fs-driver-label">Operator Mode</span>
                <div className="fs-driver-switch">
                  <button
                    type="button"
                    className={withDriver ? 'active' : ''}
                    onClick={() => setWithDriver(true)}
                  >
                    With Driver
                  </button>
                  <button
                    type="button"
                    className={!withDriver ? 'active' : ''}
                    onClick={() => setWithDriver(false)}
                  >
                    Without Driver
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="fs-results-section">
            <div className="fs-results-head">
              <h2>
                Best Suited Providers for {SESSION_SLOTS.find((s) => s.id === slotId)?.label} ({rankedProviders.length})
              </h2>
              <span>Ranked by estimated total slot cost (Base + Operator + Mobilization − CHC Subsidy)</span>
            </div>

            {rankedProviders.length > 0 ? (
              <div className="fs-providers-grid">
                {rankedProviders.map((prov, index) => {
                  const isBest = index === 0;
                  return (
                    <article key={prov.id} className={`fs-provider-card ${isBest ? 'best' : ''}`}>
                      <div className="fs-card-media-row">
                        <img
                          src={prov.imageUrl}
                          alt={prov.name}
                          className="fs-card-thumb"
                          loading="lazy"
                        />
                        <div className="fs-card-head-info">
                          <div className="fs-card-top">
                            <span className={`fs-rank-badge ${isBest ? 'best' : ''}`}>
                              {isBest ? 'Best Value' : prov.recommendationBadge}
                            </span>
                            <span className="fs-rating-text">{prov.rating} / 5</span>
                          </div>
                          <h3>{prov.name}</h3>
                          <p className="fs-card-meta">
                            {prov.distanceKm} km away • {prov.supportsSelfDrive ? 'Self-Drive / Operator' : 'With Operator'}
                          </p>
                        </div>
                      </div>

                      <div className="fs-impl-tags">
                        {prov.implements.slice(0, 3).map((imp) => (
                          <span key={imp} className="fs-impl-pill">{imp}</span>
                        ))}
                      </div>

                      <div className="fs-price-row">
                        <div>
                          <span className="fs-total-label">{prov.quote.area} Acres • {prov.quote.slotLabel.split(' ')[0]}</span>
                          <strong className="fs-total-price">₹{prov.quote.totalCost.toLocaleString('en-IN')}</strong>
                        </div>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => setBreakdownTarget(prov)}
                        >
                          Breakdown
                        </button>
                      </div>

                      <div className="fs-card-actions">
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => openBookingModal(prov)}
                        >
                          Book Slot
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="fs-empty-card">
                <h3>No providers match this Self-Drive / Implement filter</h3>
                <p>Try switching to With Driver mode or clearing the implement filter.</p>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => {
                    setWithDriver(true);
                    setImplementFilter('');
                    setCategory('All Services');
                  }}
                >
                  Reset Service Filters
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB 2: DEDICATED SERVICE PROVIDERS DIRECTORY */}
      {activeTab === 'providers' && (
        <section className="fs-directory-section">
          <div className="fs-results-head">
            <div>
              <h2>Verified Service Providers, CHC Hubs &amp; Labour Gangs ({directoryProviders.length})</h2>
              <span>Browse tractor fleets, driver availability, completed jobs, and session rates directly.</span>
            </div>
            <button type="button" className="btn-primary btn-sm" onClick={openOnboardTab}>
              + List Your Fleet / Crew
            </button>
          </div>

          <div className="fs-category-pills" style={{ marginBottom: '18px', borderBottom: 0, paddingBottom: 0 }}>
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`fs-cat-btn ${dirCategory === cat ? 'active' : ''}`}
                onClick={() => setDirCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="fs-providers-grid">
            {directoryProviders.map((prov) => {
              const morningQ = calculateSessionQuote(prov, { slotId: 'morning', acres, withDriver: true });
              const afternoonQ = calculateSessionQuote(prov, { slotId: 'afternoon', acres, withDriver: true });
              const eveningQ = calculateSessionQuote(prov, { slotId: 'evening', acres, withDriver: true });
              const fullDayQ = calculateSessionQuote(prov, { slotId: 'fullday', acres, withDriver: true });

              return (
                <article key={prov.id} className="fs-provider-card">
                  <div className="fs-card-media-row">
                    <img
                      src={prov.imageUrl}
                      alt={prov.name}
                      className="fs-card-thumb"
                      loading="lazy"
                    />
                    <div className="fs-card-head-info">
                      <div className="fs-card-top">
                        <span className="fs-rank-badge best">{prov.category}</span>
                        <span className="fs-rating-text">{prov.rating} / 5</span>
                      </div>
                      <h3>{prov.name}</h3>
                      <p className="fs-card-meta">
                        {prov.district} • {prov.distanceKm} km • {prov.supportsSelfDrive ? 'Self-Drive / Operator' : 'With Operator'}
                      </p>
                    </div>
                  </div>

                  <div className="fs-impl-tags">
                    {prov.implements.slice(0, 3).map((imp) => (
                      <span key={imp} className="fs-impl-pill">{imp}</span>
                    ))}
                  </div>

                  <div className="fs-session-rates-strip">
                    <div>
                      <span>Morning</span>
                      <strong>₹{morningQ.totalCost.toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span>Afternoon</span>
                      <strong>₹{afternoonQ.totalCost.toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span>Evening</span>
                      <strong>₹{eveningQ.totalCost.toLocaleString('en-IN')}</strong>
                    </div>
                    <div>
                      <span>Full Day</span>
                      <strong>₹{fullDayQ.totalCost.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <div className="fs-card-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => openBookingModal(prov, afternoonQ)}
                    >
                      Book Provider ({acres} Ac)
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: PROVIDER ONBOARDING (LIST YOUR FLEET / CREW) */}
      {activeTab === 'onboard' && (
        <section className="fs-onboard-card">
          <div className="fs-results-head">
            <div>
              <h2>Become a Service Provider — List Your Fleet or Crew</h2>
              <span>Local tractor owners, CHC operators, and field labour supervisors can publish machinery or crews to AgroGuide.</span>
            </div>
          </div>

          <form onSubmit={handleOnboardProvider} className="fs-onboard-form">
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label" htmlFor="prov-name">CHC Hub / Tractor Owner / Crew Name *</label>
                <input
                  id="prov-name"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Grewal 65 HP Tractor & Super Seeder Hub"
                  value={providerForm.name}
                  onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prov-cat">Primary Service Category *</label>
                <select
                  id="prov-cat"
                  className="form-control"
                  value={providerForm.category}
                  onChange={(e) => setProviderForm({ ...providerForm, category: e.target.value })}
                >
                  {SERVICE_CATEGORIES.filter((c) => c !== 'All Services').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label" htmlFor="prov-impl">Available Implements / Crew Tasks (Comma-separated) *</label>
                <input
                  id="prov-impl"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Happy Seeder, Rotavator, Baler"
                  value={providerForm.implementsText}
                  onChange={(e) => setProviderForm({ ...providerForm, implementsText: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prov-dist">District &amp; Service Distance (km)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '8px' }}>
                  <input
                    id="prov-dist"
                    type="text"
                    className="form-control"
                    value={providerForm.district}
                    onChange={(e) => setProviderForm({ ...providerForm, district: e.target.value })}
                  />
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={providerForm.distanceKm}
                    onChange={(e) => setProviderForm({ ...providerForm, distanceKm: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label" htmlFor="prov-rate">Base Rate (₹ / Acre) *</label>
                <input
                  id="prov-rate"
                  type="number"
                  min="300"
                  className="form-control"
                  value={providerForm.baseRatePerAcre}
                  onChange={(e) => setProviderForm({ ...providerForm, baseRatePerAcre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prov-op">Driver / Operator Fee (₹ / Session)</label>
                <input
                  id="prov-op"
                  type="number"
                  min="0"
                  className="form-control"
                  value={providerForm.operatorChargePerSession}
                  onChange={(e) => setProviderForm({ ...providerForm, operatorChargePerSession: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                <label className="checkbox-styled-label">
                  <input
                    type="checkbox"
                    checked={providerForm.supportsSelfDrive}
                    onChange={(e) => setProviderForm({ ...providerForm, supportsSelfDrive: e.target.checked })}
                  />
                  <span>Allow Self-Drive (Without Driver)</span>
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-primary">Publish Service Provider Listing</button>
              <button type="button" className="btn-secondary" onClick={() => setActiveTab('providers')}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      {/* Active Session Bookings */}
      {serviceBookings.length > 0 && (
        <section className="fs-bookings-section">
          <h2>Your Confirmed Machinery &amp; Crew Sessions ({serviceBookings.length})</h2>
          <div className="fs-bookings-list">
            {serviceBookings.map((b) => (
              <div key={b.id} className="fs-booking-row">
                <div>
                  <strong>{b.providerName}</strong>
                  <span className="fs-booking-meta">
                    {b.date} • {b.slotLabel} • {b.acres} Acres ({b.driverMode}) • {b.district}
                  </span>
                </div>
                <div className="fs-booking-right">
                  <strong>₹{b.totalCost.toLocaleString('en-IN')}</strong>
                  <span className="fs-status-pill">{b.status}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Cost Breakdown Modal */}
      <Modal
        isOpen={Boolean(breakdownTarget)}
        onClose={() => setBreakdownTarget(null)}
        title={breakdownTarget ? `Cost Breakdown — ${breakdownTarget.name}` : 'Cost Breakdown'}
        maxWidth="500px"
      >
        {breakdownTarget && (
          <div>
            <div className="fs-breakdown-box" style={{ marginBottom: '16px' }}>
              <div><span>Session Slot</span><strong>{breakdownTarget.quote.slotLabel}</strong></div>
              <div><span>Base Rate ({breakdownTarget.quote.area} Acres)</span><strong>₹{breakdownTarget.quote.baseCost.toLocaleString('en-IN')}</strong></div>
              <div><span>Operator / Driver</span><strong>₹{breakdownTarget.quote.operatorCost.toLocaleString('en-IN')}</strong></div>
              <div><span>Fuel &amp; Mobilization ({breakdownTarget.distanceKm} km round-trip)</span><strong>₹{breakdownTarget.quote.transportCost.toLocaleString('en-IN')}</strong></div>
              <div className="discount"><span>CHC / Bundle Subsidy</span><strong>− ₹{breakdownTarget.quote.discount.toLocaleString('en-IN')}</strong></div>
              <div className="total"><span>Estimated Total</span><strong>₹{breakdownTarget.quote.totalCost.toLocaleString('en-IN')}</strong></div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const target = breakdownTarget;
                  setBreakdownTarget(null);
                  openBookingModal(target);
                }}
              >
                Book This Slot
              </button>
              <button type="button" className="btn-secondary" onClick={() => setBreakdownTarget(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Booking Modal */}
      <Modal
        isOpen={Boolean(bookingTarget)}
        onClose={() => setBookingTarget(null)}
        title="Confirm Farm Service Session"
        maxWidth="540px"
      >
        {bookingTarget && (
          <form onSubmit={handleConfirmBooking} className="fs-confirm-form">
            <div className="fs-breakdown-box" style={{ marginBottom: '14px' }}>
              <div><span>Provider</span><strong>{bookingTarget.name}</strong></div>
              <div><span>Date &amp; Slot</span><strong>{date} • {(bookingTarget.quote || calculateSessionQuote(bookingTarget, { slotId, acres, withDriver })).slotLabel}</strong></div>
              <div><span>Mode</span><strong>{withDriver ? 'With Operator / Driver' : 'Self-Drive'}</strong></div>
              <div className="total">
                <span>Estimated Total</span>
                <strong>₹{(bookingTarget.quote || calculateSessionQuote(bookingTarget, { slotId, acres, withDriver })).totalCost.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fs-booking-notes">Field Gate Landmark / Instructions (Optional)</label>
              <textarea
                id="fs-booking-notes"
                rows="3"
                className="form-control"
                placeholder="e.g. Samrala Canal Road Plot A, gate opens at 06:00 AM..."
                value={bookingNotes}
                onChange={(e) => setBookingNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-primary">Confirm Booking</button>
              <button type="button" className="btn-secondary" onClick={() => setBookingTarget(null)}>Cancel</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Authorization Notice Modal */}
      <Modal
        isOpen={Boolean(authErrorMsg)}
        onClose={() => setAuthErrorMsg(null)}
        title="Service Provider Authorization Required"
        maxWidth="460px"
      >
        <p style={{ color: '#475569', marginBottom: '18px' }}>{authErrorMsg}</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setAuthErrorMsg(null);
              navigate('/profile?role=service_provider&redirect=%2Fservices%2Fprovider');
            }}
          >
            Go to Profile
          </button>
          <button type="button" className="btn-secondary" onClick={() => setAuthErrorMsg(null)}>
            Close
          </button>
        </div>
      </Modal>
    </main>
  );
}
