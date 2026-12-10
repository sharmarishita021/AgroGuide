import React, { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './FarmServices.css';
import {
  FARM_SERVICE_PROVIDERS,
  SERVICE_CATEGORIES,
  SESSION_SLOTS
} from '../data/farmServicesData';
import { useAuth } from '../context/AuthContext';

const SLOT_MULT = { morning: 1, afternoon: 0.95, evening: 1.05, fullday: 1.8 };
const EMPTY_FORM = (district) => ({
  name: '',
  category: 'Tractors',
  implementsText: 'Happy Seeder, Rotavator',
  district,
  distanceKm: '8',
  baseRatePerAcre: '1350',
  operatorChargePerSession: '550',
  supportsSelfDrive: true
});

function getQuote(prov, { slotId, acres, withDriver }) {
  const area = Math.max(1, Number(acres) || 1);
  const slot = SESSION_SLOTS.find((s) => s.id === slotId) || SESSION_SLOTS[0];
  const base = Math.round(area * (prov.baseRatePerAcre || 1000) * (SLOT_MULT[slotId] || 1));
  const op = withDriver ? prov.operatorChargePerSession || 0 : 0;
  const fuel = (prov.distanceKm || 5) * (prov.fuelRatePerKm || 20) * 2;
  const discount = prov.subsidyDiscount || 0;
  return {
    area,
    slotLabel: slot.label,
    totalCost: Math.max(200, base + op + fuel - discount)
  };
}

export default function FarmServices({ providerView = false }) {
  const navState = useLocation().state || {};
  const navigate = useNavigate();
  const {
    currentUser,
    serviceBookings = [],
    addServiceBooking,
    customServiceProviders = [],
    addServiceProvider
  } = useAuth();

  const district = navState.district || currentUser?.district || 'Ludhiana';
  const [tab, setTab] = useState(providerView ? 'onboard' : 'book');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [category, setCategory] = useState(navState.category || 'All Services');
  const [implement, setImplement] = useState(navState.implement || '');
  const [date, setDate] = useState('2026-11-06');
  const [slotId, setSlotId] = useState('morning');
  const [acres, setAcres] = useState(navState.acres || currentUser?.landArea || currentUser?.landSize || '10');
  const [withDriver, setWithDriver] = useState(true);

  const [bookingProv, setBookingProv] = useState(null);
  const [notes, setNotes] = useState('');
  const [dirCat, setDirCat] = useState('All Services');
  const [form, setForm] = useState(() => EMPTY_FORM(district));

  const allProviders = useMemo(
    () => [...customServiceProviders, ...FARM_SERVICE_PROVIDERS],
    [customServiceProviders]
  );

  const matched = useMemo(() => {
    const q = implement.trim().toLowerCase();
    return allProviders
      .filter((p) => {
        const catOk = category === 'All Services' || p.category === category;
        const drvOk = withDriver || p.supportsSelfDrive;
        const impOk = !q || (p.implements || []).some((i) => i.toLowerCase().includes(q)) || p.name.toLowerCase().includes(q);
        return catOk && drvOk && impOk;
      })
      .map((p) => ({ ...p, quote: getQuote(p, { slotId, acres, withDriver }) }))
      .sort((a, b) => a.quote.totalCost - b.quote.totalCost);
  }, [allProviders, category, implement, slotId, acres, withDriver]);

  const directory = useMemo(
    () => allProviders.filter((p) => dirCat === 'All Services' || p.category === dirCat),
    [allProviders, dirCat]
  );

  const hasRole = (roles) => {
    if (!currentUser) return false;
    const userRoles = currentUser.roles || [currentUser.role];
    return roles.some((r) => userRoles.includes(r));
  };

  const startBooking = (prov, quote = null) => {
    if (!currentUser) return navigate('/profile?role=kisan&redirect=%2Fservices');
    if (!hasRole(['kisan', 'seller', 'service_provider'])) {
      return setErr('Register as a Kisan or Seller in your Profile first.');
    }
    setBookingProv(quote ? { ...prov, quote } : { ...prov, quote: prov.quote || getQuote(prov, { slotId, acres, withDriver }) });
  };

  const openOnboard = () => {
    if (!currentUser) return navigate('/profile?role=service_provider&redirect=%2Fservices%2Fprovider');
    if (!hasRole(['service_provider'])) return setErr('Register as a Service Provider in your Profile first.');
    setTab('onboard');
  };

  const onBook = (e) => {
    e.preventDefault();
    if (!bookingProv) return;
    addServiceBooking({
      providerName: bookingProv.name,
      category: bookingProv.category,
      implement: implement || bookingProv.implements?.[0] || bookingProv.category,
      district,
      date,
      slotLabel: bookingProv.quote.slotLabel,
      acres: Number(acres),
      driverMode: withDriver ? 'With Driver' : 'Self-Drive',
      totalCost: bookingProv.quote.totalCost,
      notes: notes.trim()
    });
    setMsg(`Booked ${bookingProv.name} for ${date}.`);
    setBookingProv(null);
    setNotes('');
  };

  const onAddProvider = (e) => {
    e.preventDefault();
    if (!hasRole(['service_provider'])) return setErr('Only Service Providers can list a fleet.');
    const name = form.name.trim();
    if (!name) return;
    const list = form.implementsText.split(',').map((s) => s.trim()).filter(Boolean);
    addServiceProvider({
      name,
      ownerName: currentUser?.name || 'Local Owner',
      category: form.category,
      implements: list.length ? list : ['Tractor Only'],
      district: form.district.trim() || district,
      distanceKm: Math.max(1, Number(form.distanceKm) || 8),
      baseRatePerAcre: Math.max(300, Number(form.baseRatePerAcre) || 1200),
      operatorChargePerSession: Math.max(0, Number(form.operatorChargePerSession) || 0),
      supportsSelfDrive: Boolean(form.supportsSelfDrive),
      fuelRatePerKm: 20,
      subsidyDiscount: 200
    });
    setMsg(`Listed "${name}".`);
    setForm(EMPTY_FORM(district));
    setTab('providers');
  };

  return (
    <main className="farm-services-page container">
      <header className="fs-hero">
        <span className="fs-eyebrow">CUSTOM HIRING CENTRE</span>
        <h1>Farm Services &amp; Tractors</h1>
        <p>Book tractors, implements, and crews in <strong>{district}</strong>.</p>
        <div className="fs-hero-tabs">
          {[['book', 'Book Machinery'], ['providers', `Providers (${allProviders.length})`]].map(([k, lbl]) => (
            <button key={k} type="button" className={`fs-hero-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{lbl}</button>
          ))}
          <button type="button" className={`fs-hero-tab ${tab === 'onboard' ? 'active' : ''}`} onClick={openOnboard}>List Fleet</button>
        </div>
      </header>

      {msg && <div className="fs-prefill-banner">{msg} <button type="button" className="btn-secondary btn-sm" onClick={() => setMsg('')}>OK</button></div>}

      {bookingProv && (
        <section className="fs-onboard-card" style={{ marginBottom: '16px' }}>
          <h3>Book {bookingProv.name} — ₹{bookingProv.quote.totalCost.toLocaleString('en-IN')}</h3>
          <form onSubmit={onBook} className="fs-confirm-form">
            <div className="form-group">
              <label className="form-label">Notes</label>
              <input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Field landmark or timing..." />
            </div>
            <button type="submit" className="btn-primary btn-sm">Confirm</button>
            <button type="button" className="btn-secondary btn-sm" style={{ marginLeft: '8px' }} onClick={() => setBookingProv(null)}>Cancel</button>
          </form>
        </section>
      )}

      {tab === 'book' && (
        <>
          <section className="fs-controls-card">
            <div className="fs-category-pills">
              {SERVICE_CATEGORIES.map((c) => (
                <button key={c} type="button" className={`fs-cat-btn ${category === c ? 'active' : ''}`} onClick={() => { setCategory(c); setImplement(''); }}>{c}</button>
              ))}
            </div>
            <div className="fs-session-grid">
              <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label>Slot
                <select value={slotId} onChange={(e) => setSlotId(e.target.value)}>
                  {SESSION_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              <label>Acres<input type="number" min="1" step="0.5" value={acres} onChange={(e) => setAcres(e.target.value)} /></label>
              <label>Implement<input placeholder="Happy Seeder, Baler..." value={implement} onChange={(e) => setImplement(e.target.value)} /></label>
              <div className="fs-driver-toggle-wrap">
                <span className="fs-driver-label">Driver</span>
                <div className="fs-driver-switch">
                  <button type="button" className={withDriver ? 'active' : ''} onClick={() => setWithDriver(true)}>With</button>
                  <button type="button" className={!withDriver ? 'active' : ''} onClick={() => setWithDriver(false)}>Without</button>
                </div>
              </div>
            </div>
          </section>

          <section className="fs-results-section">
            <h2>Matched Providers ({matched.length})</h2>
            <div className="fs-providers-grid">
              {matched.map((p, i) => (
                <article key={p.id} className={`fs-provider-card ${i === 0 ? 'best' : ''}`}>
                  <div className="fs-card-media-row">
                    <img src={p.imageUrl} alt={p.name} className="fs-card-thumb" loading="lazy" />
                    <div>
                      <span className={`fs-rank-badge ${i === 0 ? 'best' : ''}`}>{i === 0 ? 'Best Value' : p.category}</span>
                      <h3>{p.name}</h3>
                      <p className="fs-card-meta">{p.distanceKm} km • {p.rating}/5</p>
                    </div>
                  </div>
                  <div className="fs-impl-tags">{(p.implements || []).slice(0, 3).map((imp) => <span key={imp} className="fs-impl-pill">{imp}</span>)}</div>
                  <div className="fs-price-row">
                    <strong>₹{p.quote.totalCost.toLocaleString('en-IN')}</strong>
                    <button type="button" className="btn-primary btn-sm" onClick={() => startBooking(p)}>Book Slot</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'providers' && (
        <section className="fs-directory-section">
          <div className="fs-category-pills" style={{ marginBottom: '16px', borderBottom: 0 }}>
            {SERVICE_CATEGORIES.map((c) => (
              <button key={c} type="button" className={`fs-cat-btn ${dirCat === c ? 'active' : ''}`} onClick={() => setDirCat(c)}>{c}</button>
            ))}
          </div>
          <div className="fs-providers-grid">
            {directory.map((p) => {
              const q = getQuote(p, { slotId: 'morning', acres, withDriver: true });
              return (
                <article key={p.id} className="fs-provider-card">
                  <div className="fs-card-media-row">
                    <img src={p.imageUrl} alt={p.name} className="fs-card-thumb" loading="lazy" />
                    <div><h3>{p.name}</h3><p className="fs-card-meta">{p.district} • {p.distanceKm} km</p></div>
                  </div>
                  <div className="fs-price-row">
                    <strong>₹{q.totalCost.toLocaleString('en-IN')}</strong>
                    <button type="button" className="btn-primary btn-sm" onClick={() => startBooking(p, q)}>Book</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'onboard' && (
        <section className="fs-onboard-card">
          <h2>List Fleet or Crew</h2>
          <form onSubmit={onAddProvider} className="fs-onboard-form">
            <div className="form-row-2">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{SERVICE_CATEGORIES.filter((c) => c !== 'All Services').map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="form-row-3">
              <div className="form-group"><label className="form-label">Implements</label><input className="form-control" value={form.implementsText} onChange={(e) => setForm({ ...form, implementsText: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Rate / Acre (₹)</label><input type="number" className="form-control" value={form.baseRatePerAcre} onChange={(e) => setForm({ ...form, baseRatePerAcre: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Driver Fee (₹)</label><input type="number" className="form-control" value={form.operatorChargePerSession} onChange={(e) => setForm({ ...form, operatorChargePerSession: e.target.value })} /></div>
            </div>
            <button type="submit" className="btn-primary btn-sm">Publish</button>
          </form>
        </section>
      )}

      {serviceBookings.length > 0 && (
        <section className="fs-bookings-section">
          <h2>Confirmed Sessions ({serviceBookings.length})</h2>
          <div className="fs-bookings-list">
            {serviceBookings.map((b) => (
              <div key={b.id} className="fs-booking-row">
                <div><strong>{b.providerName}</strong> <span className="fs-booking-meta">{b.date} • {b.acres} Ac • {b.driverMode}</span></div>
                <strong>₹{b.totalCost.toLocaleString('en-IN')}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {err && (
        <div className="simple-overlay" onClick={() => setErr('')}>
          <div className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <button className="dialog-close" onClick={() => setErr('')}>Close</button>
            <h3>Notice</h3>
            <p className="simple-muted">{err}</p>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: '14px', width: '100%' }}
              onClick={() => { setErr(''); navigate('/profile?role=service_provider&redirect=%2Fservices%2Fprovider'); }}
            >
              Go to Profile
            </button>
          </div>
        </div>
      )}
    </main>
  );
}