import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './KisanHub.css';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { calculateResiduePlan } from '../utils/fieldTwins';
import { RESIDUE_BUYERS, RESIDUE_OPTION_IMAGES, SESSION_SLOTS } from '../data/farmServicesData';
import { fetchZoneWeather } from '../utils/zoneWeather';
import Modal from '../components/common/Modal';

const OPTIONS = [
  { key: 'seeder', tag: 'IN-SITU', title: 'Happy Seeder / Super Seeder', img: RESIDUE_OPTION_IMAGES.seeder, cta: 'Book', nav: ['Land Prep & Ploughing', 'Happy Seeder'], rate: 1350 },
  { key: 'baling', tag: 'EX-SITU', title: 'Baling & Biomass / CBG', img: RESIDUE_OPTION_IMAGES.baling, cta: 'Book', nav: ['Harvesting & Residue Handling', 'Baler'], rate: 1500 },
  { key: 'compost', tag: 'COMPOST', title: 'Pusa Bio-Decomposer', img: RESIDUE_OPTION_IMAGES.biodecomposer, cta: 'Book', nav: ['Farm Labour & Field Crews', 'Spraying'], rate: 650 }
];

export default function KisanHub() {
  const navigate = useNavigate();
  const {
    currentUser: user,
    addFarmNote,
    residueDeals = [],
    addResidueDeal,
    updateResidueDealStatus,
    serviceBookings = [],
    addServiceBooking
  } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [roleView, setRoleView] = useState('seller');
  const [authErr, setAuthErr] = useState('');
  const [district, setDistrict] = useState(user?.district || 'Meerut, Uttar Pradesh');
  const [crop, setCrop] = useState('Paddy / Basmati');
  const [acres, setAcres] = useState(user?.landArea || user?.landSize || '2');
  const [harvestDate, setHarvestDate] = useState('2026-11-05');
  const [buyerType, setBuyerType] = useState('All');
  const [sortBy, setSortBy] = useState('payout');
  const [sellBuyer, setSellBuyer] = useState(null);
  const [weather, setWeather] = useState(null);
  const [form, setForm] = useState({ tonnes: '', pickupDate: '2026-11-08', pickupSession: 'Morning (06:00 - 11:00)', contactPhone: user?.emailOrPhone || '' });
  const [bookingOpt, setBookingOpt] = useState(null);
  const [bookingForm, setBookingForm] = useState({ date: '2026-11-06', slotId: 'morning', acres: '2', withDriver: true });

  useEffect(() => {
    const q = district.trim();
    if (!q) return setWeather(null);
    const ctrl = new AbortController();
    fetchZoneWeather(q, ctrl.signal).then(setWeather).catch((e) => e.name !== 'AbortError' && setWeather(null));
    return () => ctrl.abort();
  }, [district]);

  const plan = useMemo(() => calculateResiduePlan({ crop, acres, harvestDate }), [crop, acres, harvestDate]);
  const tonnes = Math.max(0, Number(plan.totalTonnes) || 0);

  const buyers = useMemo(() => RESIDUE_BUYERS
    .filter((b) => buyerType === 'All' || b.type === buyerType)
    .map((b) => ({ ...b, netPayout: Math.max(0, Math.round(tonnes * (b.ratePerTonne - (b.deductionPerTonne || 0)))) }))
    .sort((a, b) => (sortBy === 'nearest' ? a.distanceKm - b.distanceKm : b.netPayout - a.netPayout)), [buyerType, sortBy, tonnes]);

  const estCost = useMemo(() => {
    if (!bookingOpt) return 0;
    const area = Math.max(0.5, Number(bookingForm.acres) || 1);
    const mult = bookingForm.slotId === 'fullday' ? 1.8 : bookingForm.slotId === 'afternoon' ? 0.95 : bookingForm.slotId === 'evening' ? 1.05 : 1;
    return Math.max(200, Math.round(area * bookingOpt.rate * mult) + (bookingForm.withDriver ? 550 : 0));
  }, [bookingForm, bookingOpt]);

  const onConfirmBooking = useCallback((e) => {
    e.preventDefault();
    if (!bookingOpt || !addServiceBooking) return;
    const slot = SESSION_SLOTS.find((s) => s.id === bookingForm.slotId) || SESSION_SLOTS[0];
    addServiceBooking({
      id: `bkg-${Date.now()}`,
      userId: user?.id || null,
      farmerId: user?.id || null,
      userName: user?.name || '',
      farmerName: user?.name || 'Kisan Grower',
      providerName: `${bookingOpt.title} Unit`,
      category: bookingOpt.nav[0],
      implement: bookingOpt.nav[1],
      district: district.trim() || 'Meerut',
      date: bookingForm.date,
      slotLabel: slot?.label || 'Morning',
      acres: Math.max(0.5, Number(bookingForm.acres) || 1),
      driverMode: bookingForm.withDriver ? 'With Driver' : 'Self-Drive',
      totalCost: estCost,
      workStatus: 'Pending',
      paymentStatus: 'Unpaid',
      paymentMethod: ''
    });
    setBookingOpt(null);
    setTab('bookings');
    showToast(`Booked ${bookingOpt.title}.`, 'success');
  }, [addServiceBooking, bookingForm, bookingOpt, district, estCost, showToast, user?.id, user?.name]);

  const onConfirmDeal = useCallback((e) => {
    e.preventDefault();
    if (!sellBuyer) return;
    const qty = Math.max(0.5, Number(form.tonnes) || tonnes || 1);
    const zone = district.trim() || 'Meerut';
    addResidueDeal({
      ...form,
      contactPhone: form.contactPhone.trim(),
      buyerName: sellBuyer.name,
      buyerType: sellBuyer.type,
      farmerName: user?.name || 'Kisan Grower',
      farmerId: user?.id,
      userId: user?.id,
      crop,
      district: zone,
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
        {weather && <p className="kh-card-sub">{weather.place.toUpperCase()}: {weather.temp}°C • RAIN {weather.rain}MM • WIND {weather.wind}KM/H</p>}
        <div className="kh-tabs">
          <button type="button" className={`kh-tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Overview</button>
          <button type="button" className={`kh-tab-btn ${tab === 'buyers' ? 'active' : ''}`} onClick={() => setTab('buyers')}>Buyers ({RESIDUE_BUYERS.length})</button>
          <button type="button" className={`kh-tab-btn ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>Bookings ({serviceBookings.length})</button>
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
            <div><span>RESIDUE</span><strong>{plan.totalTonnes}T ({plan.area} Ac)</strong></div>
            <div><span>SOWING</span><strong>{plan.sowingWindow}</strong></div>
            <div><span>TOP PAYOUT</span><strong>₹{(buyers[0]?.netPayout || plan.netBalingValue).toLocaleString('en-IN')}</strong></div>
          </div>

          <div className="kh-options-grid">
            {OPTIONS.map((o) => (
              <article key={o.key} className="kh-option-card">
                <div className="kh-option-media"><img src={o.img} alt={o.title} loading="lazy" /><span className="kh-media-tag">{o.tag}</span></div>
                <div className="kh-option-body">
                  <h3>{o.title}</h3>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn-primary btn-sm" onClick={() => { if (!user) return navigate('/profile?role=kisan&redirect=%2Fkisan-hub'); setBookingOpt(o); setBookingForm((p) => ({ ...p, date: harvestDate, acres: String(acres || 2) })); }}>{o.cta}</button>
                    <button type="button" className="btn-secondary btn-sm" onClick={() => navigate('/services', { state: { category: o.nav[0], implement: o.nav[1], acres: String(acres), district: district.trim() || 'Meerut' } })}>Services</button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="kh-actions-row">
            <button type="button" className="btn-primary" onClick={() => { addFarmNote({ title: `Stubble Plan: ${crop} (${acres} Ac)`, detail: `${plan.totalTonnes}T residue.` }); showToast('Saved to farm vault.', 'success'); }}>Save Vault</button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/consultation', { state: { prefillNote: `Stubble Query (${district}, ${acres} Ac, ${crop}): ${plan.totalTonnes}T.` } })}>Consult</button>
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
                <select value={buyerType} onChange={(e) => setBuyerType(e.target.value)}><option value="All">All Types</option><option value="CBG / Bio-CNG">CBG / Bio-CNG</option><option value="Pellet / Co-Firing">Pellet Units</option><option value="Dairy / Fodder">Dairy / Fodder</option><option value="CHC Baler Operator">CHC Balers</option></select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="payout">Highest Payout</option><option value="nearest">Nearest Pickup</option></select>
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
              {residueDeals.length ? residueDeals.map((d) => {
                const paidDone = d.paymentStatus === 'Paid';
                return (
                  <div key={d.id} className="kh-deal-row">
                    <span>
                      <strong>{d.farmerName}</strong> — {d.tonnes}T ({d.crop}) • ₹{(d.netPayout || 0).toLocaleString('en-IN')} •{' '}
                      <strong>{paidDone ? `Payment Completed (${d.paymentMethod || 'Paid'})` : 'Payment Pending'}</strong>
                    </span>
                    <select value={d.status || 'Open for Offers'} onChange={(e) => updateResidueDealStatus && updateResidueDealStatus(d.id, e.target.value)}>
                      <option value="Open for Offers">Open for Offers</option>
                      <option value="Pickup Requested">Pickup Requested</option>
                      <option value="Slot Confirmed">Slot Confirmed</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                );
              }) : <p>No active lots submitted yet.</p>}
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

      <Modal isOpen={Boolean(bookingOpt)} onClose={() => setBookingOpt(null)} title={bookingOpt ? `Book ${bookingOpt.title} — ₹${estCost.toLocaleString('en-IN')}` : 'Book'} maxWidth="440px">
        {bookingOpt && (
          <form onSubmit={onConfirmBooking} className="kh-sell-form">
            <label className="form-label">Date<input type="date" className="form-control" value={bookingForm.date} onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })} required /></label>
            <label className="form-label">Slot<select className="form-control" value={bookingForm.slotId} onChange={(e) => setBookingForm({ ...bookingForm, slotId: e.target.value })}>{SESSION_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
            <label className="form-label">Acres<input type="number" min="0.5" step="0.5" className="form-control" value={bookingForm.acres} onChange={(e) => setBookingForm({ ...bookingForm, acres: e.target.value })} required /></label>
            <button type="submit" className="btn-primary">Confirm</button>
          </form>
        )}
      </Modal>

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