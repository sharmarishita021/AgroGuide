import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './FarmHub.css';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FARM_SERVICE_PROVIDERS, RESIDUE_BUYERS, SERVICE_CATEGORIES, SESSION_SLOTS } from '../data/farmServicesData';
import { fetchZoneWeather } from '../utils/zoneWeather';
import Modal from '../components/common/Modal';
const CROP_RATES = {
  'Paddy / Basmati': { rate: 2.4, window: 'Days 1 to 7 post-harvest (residual moisture ideal)' },
  Wheat: { rate: 1.6, window: 'Within 10 days post-harvest for timely sowing' },
  Sugarcane: { rate: 3.2, window: 'Immediate mulching or ratoon prep post-harvest' }
};

function HubNavigation({ section, onChange }) {
  return (
    <nav className="farm-hub-tabs" aria-label="Farm hub sections">
      <button type="button" aria-pressed={section === 'field'} onClick={() => onChange('field')}>Field Hub</button>
      <button type="button" aria-pressed={section === 'services'} onClick={() => onChange('services')}>Farm Services</button>
    </nav>
  );
}

function FieldHub({ section, setSection }) {
  const navigate = useNavigate();
  const { currentUser: user, addFarmNote, residueDeals = [], addResidueDeal, updateResidueDealStatus, serviceBookings = [] } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [roleView, setRoleView] = useState('seller');
  const [authErr, setAuthErr] = useState('');
  const [district, setDistrict] = useState(user?.district || 'Ludhiana, Punjab');
  const [crop, setCrop] = useState('Paddy / Basmati');
  const [acres, setAcres] = useState(user?.landArea || user?.landSize || '2');
  const [harvestDate, setHarvestDate] = useState('2026-11-05');
  const [buyerType, setBuyerType] = useState('All');
  const [sortBy, setSortBy] = useState('payout');
  const [sellBuyer, setSellBuyer] = useState(null);
  const [weatherResult, setWeatherResult] = useState({ district: '', weather: null });
  const [form, setForm] = useState({ tonnes: '', pickupDate: '2026-11-08', pickupSession: 'Morning (06:00 - 11:00)', contactPhone: user?.emailOrPhone || '' });

  useEffect(() => {
    const q = district.trim();
    if (!q) return undefined;
    const ctrl = new AbortController();
    fetchZoneWeather(q, ctrl.signal)
      .then((weather) => setWeatherResult({ district: q, weather }))
      .catch((e) => e.name !== 'AbortError' && setWeatherResult({ district: q, weather: null }));
    return () => ctrl.abort();
  }, [district]);

  const weather = weatherResult.district === district.trim() ? weatherResult.weather : null;

  const area = Math.max(0, Number(acres) || 0);
  const cropCfg = CROP_RATES[crop] || CROP_RATES['Paddy / Basmati'];
  const tonnes = Number((area * cropCfg.rate).toFixed(2));

  const buyers = useMemo(() => RESIDUE_BUYERS
    .filter((b) => buyerType === 'All' || b.type === buyerType)
    .map((b) => ({ ...b, netPayout: Math.max(0, Math.round(tonnes * (b.ratePerTonne - (b.deductionPerTonne || 0)))) }))
    .sort((a, b) => (sortBy === 'nearest' ? a.distanceKm - b.distanceKm : b.netPayout - a.netPayout)), [buyerType, sortBy, tonnes]);

  const summary = useMemo(() => {
    const payouts = buyers.map((b) => b.netPayout);
    const top = payouts.length ? Math.max(...payouts) : 0;
    const min = payouts.length ? Math.min(...payouts) : 0;
    const avg = payouts.length ? Math.round(payouts.reduce((a, b) => a + b, 0) / payouts.length) : 0;
    return { top, min, avg, perAcreTop: area > 0 ? Math.round(top / area) : 0 };
  }, [area, buyers]);

  const onConfirmDeal = useCallback((e) => {
    e.preventDefault();
    if (!sellBuyer) return;
    const qty = Math.max(0.5, Number(form.tonnes) || tonnes || 1);
    addResidueDeal({
      ...form,
      contactPhone: form.contactPhone.trim(),
      buyerName: sellBuyer.name,
      buyerType: sellBuyer.type,
      farmerName: user?.name || 'Kisan Grower',
      farmerId: user?.id,
      userId: user?.id,
      crop,
      district: district.trim() || 'Ludhiana',
      tonnes: qty,
      ratePerTonne: sellBuyer.ratePerTonne,
      netPayout: Math.round(qty * (sellBuyer.ratePerTonne - (sellBuyer.deductionPerTonne || 0))),
      pickupWindow: `${form.pickupDate} • ${form.pickupSession}`,
      workStatus: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: ''
    });
    setSellBuyer(null);
    showToast(`Pickup requested for ${qty}T with ${sellBuyer.name}.`, 'success');
  }, [addResidueDeal, crop, district, form, sellBuyer, showToast, tonnes, user?.id, user?.name]);

  const onSwitchRole = useCallback(() => {
    if (!user) return navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub');
    const roles = user.roles || (user.role ? [user.role] : []);
    if (!roles.includes('residue_buyer') && !roles.includes('seller')) return setAuthErr('Register as a Residue Buyer or Seller in your Profile first.');
    setRoleView('buyer');
  }, [navigate, user]);

  return (
    <main className="kisanhub-page container">
      <header className="kh-hero">
        <span className="kh-eyebrow">KISAN HUB</span>
        <h1>Kisan Hub</h1>
        <p>Plan crop residue, compare local buyers, and follow pickup requests.</p>
        <HubNavigation section={section} onChange={setSection} />
        {weather && <p className="kh-card-sub">{weather.place.toUpperCase()}: {weather.temp}°C • RAIN {weather.rain}MM • WIND {weather.wind}KM/H</p>}
        <div className="kh-tabs">
          {['overview', 'buyers', 'bookings'].map((t) => (
            <button key={t} type="button" className={`kh-tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'overview' ? 'Overview' : t === 'buyers' ? `Buyers (${RESIDUE_BUYERS.length})` : `Bookings (${serviceBookings.length})`}
            </button>
          ))}
        </div>
      </header>

      {tab === 'overview' && (
        <section className="kh-panel">
          <div className="kh-inputs-grid">
            <label>District<input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} /></label>
            <label>Crop<select value={crop} onChange={(e) => setCrop(e.target.value)}><option value="Paddy / Basmati">Paddy / Basmati Rice</option><option value="Wheat">Wheat</option><option value="Sugarcane">Sugarcane Trash</option></select></label>
            <label>Acres<input type="number" min="0.5" step="0.5" value={acres} onChange={(e) => setAcres(e.target.value)} /></label>
            <label>Harvest Date<input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} /></label>
          </div>

          <div className="kh-summary-strip">
            <div><span>RESIDUE</span><strong>{tonnes} T ({area} Ac)</strong><small>{cropCfg.rate} T/acre</small></div>
            <div><span>EST. AMOUNT (TOP)</span><strong>₹{summary.top.toLocaleString('en-IN')}</strong><small>Avg ₹{summary.avg.toLocaleString('en-IN')}  •  ₹{summary.perAcreTop.toLocaleString('en-IN')}/Ac</small></div>
            <div><span>SOWING</span><strong>{cropCfg.window}</strong><small>Range: ₹{summary.min.toLocaleString('en-IN')} - ₹{summary.top.toLocaleString('en-IN')}</small></div>
          </div>

          <div className="kh-actions-row">
            <button type="button" className="btn-primary" onClick={() => { addFarmNote({ title: `Stubble Plan: ${crop} (${acres} Ac)`, detail: `${tonnes}T residue • Est. top payout ₹${summary.top.toLocaleString('en-IN')}.` }); showToast('Saved to farm vault.', 'success'); }}>Save Vault</button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/consultation', { state: { prefillNote: `Stubble Query (${district}, ${acres} Ac, ${crop}): ${tonnes}T, Est. ₹${summary.top.toLocaleString('en-IN')}.` } })}>Consult</button>
          </div>
        </section>
      )}

      {tab === 'buyers' && (
        <section className="kh-panel">
          <div className="kh-buyers-toolbar">
            <h2>Buyers ({buyers.length})</h2>
            <div className="kh-role-switch">
              <button type="button" className={roleView === 'seller' ? 'active' : ''} onClick={() => setRoleView('seller')}>Seller View</button>
              <button type="button" className={roleView === 'buyer' ? 'active' : ''} onClick={onSwitchRole}>Buyer / Server Board ({residueDeals.length})</button>
            </div>
          </div>

          {roleView === 'seller' ? (
            <>
              <div className="kh-buyers-controls-bar">
                <select value={buyerType} onChange={(e) => setBuyerType(e.target.value)}>
                  <option value="All">All Types</option>
                  <option value="CBG / Bio-CNG">CBG / Bio-CNG</option>
                  <option value="Pellet / Co-Firing">Pellet Units</option>
                  <option value="Dairy / Fodder">Dairy / Fodder</option>
                  <option value="CHC Baler Operator">CHC Balers</option>
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="payout">Highest Payout</option>
                  <option value="nearest">Nearest Pickup</option>
                </select>
              </div>
              <div className="kh-buyers-grid">
                {buyers.map((b) => (
                  <article key={b.id} className="kh-buyer-card">
                    <h4>{b.name}</h4>
                    <p className="kh-buyer-cond">{b.type} • {b.distanceKm} km • ₹{b.ratePerTonne}/T</p>
                    <strong className="kh-payout-val">₹{b.netPayout.toLocaleString('en-IN')}</strong>
                    <button type="button" className="btn-primary btn-sm" onClick={() => { setSellBuyer(b); setForm((p) => ({ ...p, tonnes: String(tonnes || b.minTonnes || 1), contactPhone: user?.emailOrPhone || p.contactPhone || '' })); }}>Request Pickup</button>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="kh-deals-list">
              {residueDeals.length ? residueDeals.map((d) => (
                <div key={d.id} className="kh-deal-row">
                  <span>
                    <strong>{d.farmerName}</strong> — {d.tonnes}T ({d.crop}) • ₹{(d.netPayout || 0).toLocaleString('en-IN')} •{' '}
                    <strong>{d.paymentStatus === 'Paid' ? `Payment Completed (${d.paymentMethod || 'Paid'})` : 'Payment Pending'}</strong>
                  </span>
                  <select value={d.status || 'Open for Offers'} onChange={(e) => updateResidueDealStatus?.(d.id, e.target.value)}>
                    {['Open for Offers', 'Pickup Requested', 'Slot Confirmed', 'Completed'].map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              )) : <p>No active lots submitted yet.</p>}
            </div>
          )}
        </section>
      )}

      {tab === 'bookings' && (
        <section className="kh-panel">
          <h2>Bookings ({serviceBookings.length})</h2>
          {serviceBookings.length ? serviceBookings.map((b) => (
            <div key={b.id} className="kh-deal-row">
              <span><strong>{b.providerName}</strong> — {b.date} • {b.acres} Ac • ₹{(b.totalCost || 0).toLocaleString('en-IN')}</span>
              <span>Work: <strong>{b.workStatus || 'Pending'}</strong> • Pay: <strong>{b.paymentStatus === 'Paid' ? `Completed (${b.paymentMethod || 'Paid'})` : 'Unpaid'}</strong></span>
            </div>
          )) : <p className="simple-muted">No bookings yet.</p>}
        </section>
      )}

      <Modal isOpen={Boolean(sellBuyer)} onClose={() => setSellBuyer(null)} title={sellBuyer ? `Sell to ${sellBuyer.name}` : 'Sell Residue'} maxWidth="440px">
        {sellBuyer && (
          <form onSubmit={onConfirmDeal} className="kh-sell-form">
            <label className="form-label">Tonnes<input type="number" min="0.5" step="0.5" className="form-control" value={form.tonnes} onChange={(e) => setForm({ ...form, tonnes: e.target.value })} required /></label>
            <label className="form-label">Pickup Date<input type="date" className="form-control" value={form.pickupDate} onChange={(e) => setForm({ ...form, pickupDate: e.target.value })} required /></label>
            <label className="form-label">Phone *<input className="form-control" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} required /></label>
            <button type="submit" className="btn-primary">Confirm Request</button>
          </form>
        )}
      </Modal>

      <Modal isOpen={Boolean(authErr)} onClose={() => setAuthErr('')} title="Access Required" maxWidth="400px">
        <p>{authErr}</p>
        <button type="button" className="btn-primary" onClick={() => navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub')}>Go to Profile</button>
      </Modal>
    </main>
  );
}


const SLOT_MULT = { morning: 1, afternoon: 0.95, evening: 1.05, fullday: 1.8 };
const EMPTY_FORM = (district) => ({ name: '', category: 'Tractors', implementsText: 'Happy Seeder, Rotavator', district, distanceKm: '8', baseRatePerAcre: '1350', operatorChargePerSession: '550', supportsSelfDrive: true });

function getQuote(prov, { slotId, acres, withDriver }) {
  const area = Math.max(1, Number(acres) || 1);
  const slot = SESSION_SLOTS.find((s) => s.id === slotId) || SESSION_SLOTS[0];
  const base = Math.round(area * (prov.baseRatePerAcre || 1000) * (SLOT_MULT[slotId] || 1));
  const op = withDriver ? prov.operatorChargePerSession || 0 : 0;
  const fuel = (prov.distanceKm || 5) * (prov.fuelRatePerKm || 20) * 2;
  return { area, slotLabel: slot.label, totalCost: Math.max(200, base + op + fuel - (prov.subsidyDiscount || 0)) };
}

function ServicesHub({ section, setSection, providerView = false }) {
  const navState = useLocation().state || {};
  const navigate = useNavigate();
  const { currentUser, serviceBookings = [], addServiceBooking, customServiceProviders = [], addServiceProvider } = useAuth();
  const { showToast } = useToast();

  const district = navState.district || currentUser?.district || 'Jaipur';
  const [tab, setTab] = useState(providerView ? 'onboard' : 'book');
  const [category, setCategory] = useState(navState.category || 'All Services');
  const [implement, setImplement] = useState(navState.implement || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotId, setSlotId] = useState('morning');
  const [acres, setAcres] = useState(navState.acres || currentUser?.landArea || currentUser?.landSize || '2');
  const [withDriver, setWithDriver] = useState(true);
  const [bookingProv, setBookingProv] = useState(null);
  const [notes, setNotes] = useState('');
  const [form, setForm] = useState(() => EMPTY_FORM(district));
  const [gate, setGate] = useState(null);

  const providers = useMemo(() => [...customServiceProviders, ...FARM_SERVICE_PROVIDERS], [customServiceProviders]);
  const matched = useMemo(() => {
    const q = implement.trim().toLowerCase();
    return providers
      .filter((p) => (category === 'All Services' || p.category === category) && (withDriver || p.supportsSelfDrive) && (!q || (p.implements || []).some((i) => i.toLowerCase().includes(q)) || p.name.toLowerCase().includes(q)))
      .map((p) => ({ ...p, quote: getQuote(p, { slotId, acres, withDriver }) }))
      .sort((a, b) => a.quote.totalCost - b.quote.totalCost);
  }, [providers, category, implement, withDriver, slotId, acres]);

  const activeQuote = useMemo(() => (bookingProv ? getQuote(bookingProv, { slotId, acres, withDriver }) : null), [acres, bookingProv, slotId, withDriver]);

  const hasRole = useCallback((roles) => {
    if (!currentUser) return false;
    const uRoles = currentUser.roles || (currentUser.role ? [currentUser.role] : []);
    return roles.some((r) => uRoles.includes(r));
  }, [currentUser]);

  const startBooking = useCallback((prov) => {
    if (!currentUser) return navigate('/profile?role=kisan&redirect=%2Fservices');
    if (!hasRole(['kisan', 'seller', 'service_provider'])) return setGate({ msg: 'Register as a Kisan or Seller first.', role: 'kisan', redirect: '/services' });
    setBookingProv(prov);
  }, [currentUser, hasRole, navigate]);

  const openOnboard = useCallback(() => {
    if (!currentUser) return navigate('/profile?role=service_provider&redirect=%2Fservices%2Fprovider');
    if (!hasRole(['service_provider'])) return setGate({ msg: 'Register as a Service Provider first.', role: 'service_provider', redirect: '/services/provider' });
    setTab('onboard');
  }, [currentUser, hasRole, navigate]);

  const onBook = useCallback((e) => {
    e.preventDefault();
    if (!bookingProv || !activeQuote) return;
    addServiceBooking({
      id: `bkg-${Date.now()}`,
      userId: currentUser?.id || null,
      farmerId: currentUser?.id || null,
      userName: currentUser?.name || '',
      farmerName: currentUser?.name || '',
      providerName: bookingProv.name,
      category: bookingProv.category,
      implement: implement.trim() || bookingProv.implements?.[0] || bookingProv.category,
      district,
      date,
      slotLabel: activeQuote.slotLabel,
      acres: Math.max(0.5, Number(acres) || 1),
      driverMode: withDriver ? 'With Driver' : 'Self-Drive',
      totalCost: activeQuote.totalCost,
      notes: notes.trim(),
      workStatus: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: ''
    });
    setBookingProv(null);
    setNotes('');
    showToast(`Booked ${bookingProv.name} for ${date}.`, 'success');
  }, [acres, activeQuote, addServiceBooking, bookingProv, currentUser?.id, currentUser?.name, date, district, implement, notes, showToast, withDriver]);

  const onAddProvider = useCallback((e) => {
    e.preventDefault();
    if (!hasRole(['service_provider'])) return;
    const name = form.name.trim();
    if (!name) return;
    const list = form.implementsText.split(',').map((s) => s.trim()).filter(Boolean);
    addServiceProvider({ name, ownerName: currentUser?.name || 'Owner', category: form.category, implements: list.length ? list : ['Tractor Only'], district: form.district.trim() || district, distanceKm: Math.max(1, Number(form.distanceKm) || 8), baseRatePerAcre: Math.max(300, Number(form.baseRatePerAcre) || 1200), operatorChargePerSession: Math.max(0, Number(form.operatorChargePerSession) || 0), supportsSelfDrive: Boolean(form.supportsSelfDrive), fuelRatePerKm: 20, subsidyDiscount: 200 });
    setForm(EMPTY_FORM(district));
    setTab('providers');
    showToast(`Listed "${name}".`, 'success');
  }, [addServiceProvider, currentUser?.name, district, form, hasRole, showToast]);

  return (
    <main className="farm-services-page container">
      <header className="fs-hero">
        <span className="fs-eyebrow">CUSTOM HIRING CENTRE</span>
        <h1>Kisan Machinery &amp; Custom Hiring</h1>
        <p>Find nearby equipment, compare quotes, and manage farm service bookings.</p>
        <HubNavigation section={section} onChange={setSection} />
        <div className="fs-hero-tabs">
          <button type="button" className={`fs-hero-tab ${tab === 'book' ? 'active' : ''}`} onClick={() => setTab('book')}>Book</button>
          <button type="button" className={`fs-hero-tab ${tab === 'providers' ? 'active' : ''}`} onClick={() => setTab('providers')}>Providers ({providers.length})</button>
          <button type="button" className={`fs-hero-tab ${tab === 'onboard' ? 'active' : ''}`} onClick={openOnboard}>List Fleet</button>
        </div>
      </header>

      {bookingProv && activeQuote && (
        <div className="simple-overlay" onClick={() => setBookingProv(null)}>
          <div role="dialog" aria-modal="true" className="edit-modal simple-panel" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-head">
              <h2>Book {bookingProv.name} — ₹{activeQuote.totalCost.toLocaleString('en-IN')}</h2>
              <button type="button" className="dialog-close" onClick={() => setBookingProv(null)}>Close</button>
            </div>
            <form onSubmit={onBook} className="simple-form fs-confirm-form">
              <div className="simple-grid">
                <label>Date<input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
                <label>Slot<select className="form-control" value={slotId} onChange={(e) => setSlotId(e.target.value)}>{SESSION_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
              </div>
              <div className="simple-grid">
                <label>Acres<input type="number" min="0.5" step="0.5" className="form-control" value={acres} onChange={(e) => setAcres(e.target.value)} required /></label>
                <label>Mode<select className="form-control" value={withDriver ? 'driver' : 'self'} onChange={(e) => setWithDriver(e.target.value === 'driver')}><option value="driver">With Driver</option>{bookingProv.supportsSelfDrive && <option value="self">Self-Drive</option>}</select></label>
              </div>
              <label>Notes<input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Field landmark..." /></label>
              <button type="submit" className="btn-primary btn-sm" style={{ marginTop: '8px' }}>Confirm</button>
            </form>
          </div>
        </div>
      )}

      {tab === 'book' && (
        <>
          <section className="fs-controls-card">
            <div className="fs-category-pills">
              {SERVICE_CATEGORIES.map((c) => <button key={c} type="button" className={`fs-cat-btn ${category === c ? 'active' : ''}`} onClick={() => { setCategory(c); setImplement(''); }}>{c}</button>)}
            </div>
            <div className="fs-session-grid">
              <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label>Slot<select value={slotId} onChange={(e) => setSlotId(e.target.value)}>{SESSION_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
              <label>Acres<input type="number" min="0.5" step="0.5" value={acres} onChange={(e) => setAcres(e.target.value)} /></label>
              <label>Implement<input value={implement} onChange={(e) => setImplement(e.target.value)} placeholder="Happy Seeder..." /></label>
              <div className="fs-driver-toggle-wrap">
                <button type="button" className={withDriver ? 'active' : ''} onClick={() => setWithDriver(true)}>With Driver</button>
                <button type="button" className={!withDriver ? 'active' : ''} onClick={() => setWithDriver(false)}>Self-Drive</button>
              </div>
            </div>
          </section>

          <section className="fs-results-section">
            <h2>Providers ({matched.length})</h2>
            {matched.length ? (
              <div className="fs-providers-grid">
                {matched.map((p, i) => (
                  <article key={p.id} className={`fs-provider-card ${i === 0 ? 'best' : ''}`}>
                    <div className="fs-card-media-row">
                      <img src={p.imageUrl} alt={p.name} className="fs-card-thumb" loading="lazy" />
                      <div><h3>{p.name}</h3><p className="fs-card-meta">{p.distanceKm} km • {p.rating}/5</p></div>
                    </div>
                    <div className="fs-price-row">
                      <strong>₹{p.quote.totalCost.toLocaleString('en-IN')}</strong>
                      <button type="button" className="btn-primary btn-sm" onClick={() => startBooking(p)}>Book Slot</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="simple-muted">No matching providers.</p>}
          </section>
        </>
      )}

      {tab === 'providers' && (
        <div className="fs-providers-grid">
          {providers.map((p) => {
            const q = getQuote(p, { slotId: 'morning', acres, withDriver: true });
            return (
              <article key={p.id} className="fs-provider-card">
                <h3>{p.name}</h3>
                <p className="fs-card-meta">{p.district} • {p.distanceKm} km</p>
                <div className="fs-price-row"><strong>₹{q.totalCost.toLocaleString('en-IN')}</strong><button type="button" className="btn-primary btn-sm" onClick={() => startBooking({ ...p, quote: q })}>Book</button></div>
              </article>
            );
          })}
        </div>
      )}

      {tab === 'onboard' && (
        <form onSubmit={onAddProvider} className="fs-onboard-card simple-form">
          <h2>List Fleet</h2>
          <label>Name *<input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Category<select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{SERVICE_CATEGORIES.filter((c) => c !== 'All Services').map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Rate / Acre (₹)<input type="number" min="300" step="50" className="form-control" value={form.baseRatePerAcre} onChange={(e) => setForm({ ...form, baseRatePerAcre: e.target.value })} required /></label>
          <button type="submit" className="btn-primary btn-sm">Publish</button>
        </form>
      )}

      {serviceBookings.length > 0 && (
        <section className="fs-bookings-section">
          <h2>Bookings ({serviceBookings.length})</h2>
          {serviceBookings.map((b) => (
            <div key={b.id} className="fs-booking-row">
              <strong>{b.providerName}</strong>
              <span>{b.date} • {b.acres} Ac • ₹{(b.totalCost || 0).toLocaleString('en-IN')} • Work: {b.workStatus || 'Pending'} • Pay: {b.paymentStatus === 'Paid' ? `Completed (${b.paymentMethod || 'Paid'})` : 'Unpaid'}</span>
            </div>
          ))}
        </section>
      )}

      {gate && (
        <div className="simple-overlay" onClick={() => setGate(null)}>
          <div role="dialog" aria-modal="true" className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()}>
            <p>{gate.msg}</p>
            <button type="button" className="btn-primary" onClick={() => navigate(`/profile?role=${encodeURIComponent(gate.role)}&redirect=${encodeURIComponent(gate.redirect)}`)}>Go to Profile</button>
          </div>
        </div>
      )}
    </main>
  );
}
export default function FarmHub({ providerView = false }) {
  const [section, setSection] = useState(providerView ? 'services' : 'field');
  return section === 'field' ? <FieldHub section={section} setSection={setSection} /> : <ServicesHub section={section} setSection={setSection} providerView={providerView} />;
}
