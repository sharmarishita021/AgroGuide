import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './KisanHub.css';
import { useAuth } from '../context/AuthContext';
import { DISTRICTS_DATA } from '../data/localitiesData';
import { calculateResiduePlan } from '../utils/fieldTwins';
import { RESIDUE_BUYERS, RESIDUE_OPTION_IMAGES } from '../data/farmServicesData';
import Modal from '../components/common/Modal';

const OPTIONS = [
  { key: 'seeder', tag: 'IN-SITU SOWING', title: 'Happy Seeder / Super Seeder', img: RESIDUE_OPTION_IMAGES.seeder, cta: 'Book Seeder', nav: ['Land Prep & Ploughing', 'Happy Seeder'], checks: ['Use Super SMS spreader', '14–18% soil moisture', '55+ HP tractor'] },
  { key: 'baling', tag: 'EX-SITU REVENUE', title: 'Baling & Biomass / CBG', img: RESIDUE_OPTION_IMAGES.baling, cta: 'Book Baler', nav: ['Harvesting & Residue Handling', 'Baler'], checks: ['Sun-dry 48 hrs', 'Confirm pickup slot', 'Book baler + loader'] },
  { key: 'compost', tag: 'BIO-COMPOSTING', title: 'Pusa Bio-Decomposer', img: RESIDUE_OPTION_IMAGES.biodecomposer, cta: 'Book Sprayer', nav: ['Farm Labour & Field Crews', 'Spraying'], checks: ['Prep 200 L/acre solution', 'Light pre-irrigation', 'Follow with discing'] }
];

export default function KisanHub() {
  const navigate = useNavigate();
  const { currentUser, addFarmNote, residueDeals, addResidueDeal, updateResidueDealStatus } = useAuth();

  const [tab, setTab] = useState('overview');
  const [roleView, setRoleView] = useState('seller');
  const [authError, setAuthError] = useState('');
  const [district, setDistrict] = useState(currentUser?.district || 'Ludhiana');
  const [crop, setCrop] = useState('Paddy / Basmati');
  const [acres, setAcres] = useState(currentUser?.landArea || currentUser?.landSize || '45');
  const [harvestDate, setHarvestDate] = useState('2026-11-05');
  const [buyerType, setBuyerType] = useState('All');
  const [sortBy, setSortBy] = useState('payout');
  const [sellBuyer, setSellBuyer] = useState(null);
  const [form, setForm] = useState({
    tonnes: '',
    pickupDate: '2026-11-08',
    pickupSession: 'Morning (06:00 - 11:00)',
    contactPhone: currentUser?.emailOrPhone || '9876501234'
  });

  const plan = useMemo(() => calculateResiduePlan({ crop, acres, harvestDate }), [crop, acres, harvestDate]);
  const tonnes = plan.totalTonnes;

  const buyers = useMemo(() => RESIDUE_BUYERS
    .filter((b) => buyerType === 'All' || b.type === buyerType)
    .map((b) => ({ ...b, netPayout: Math.max(0, Math.round(tonnes * (b.ratePerTonne - (b.deductionPerTonne || 0)))) }))
    .sort((a, b) => (sortBy === 'nearest' ? a.distanceKm - b.distanceKm : b.netPayout - a.netPayout)), [buyerType, sortBy, tonnes]);

  const onConfirmDeal = (e) => {
    e.preventDefault();
    if (!sellBuyer) return;
    const qty = Math.max(1, Number(form.tonnes) || tonnes);
    addResidueDeal({
      ...form,
      buyerName: sellBuyer.name,
      buyerType: sellBuyer.type,
      farmerName: currentUser?.name || 'Kisan Grower',
      crop,
      district,
      tonnes: qty,
      ratePerTonne: sellBuyer.ratePerTonne,
      netPayout: Math.round(qty * (sellBuyer.ratePerTonne - (sellBuyer.deductionPerTonne || 0))),
      pickupWindow: `${form.pickupDate} • ${form.pickupSession}`
    });
    setSellBuyer(null);
  };

  const onSwitchRole = () => {
    if (!currentUser) return navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub');
    const roles = currentUser.roles || [currentUser.role];
    if (!roles.includes('residue_buyer') && !roles.includes('seller')) {
      return setAuthError('Register as a Residue Buyer or Seller in your Profile first.');
    }
    setRoleView('buyer');
  };

  const desc = (k) => k === 'seeder'
    ? `Sow wheat in 1–7 days; saves ₹${plan.seederSavings.toLocaleString('en-IN')}.`
    : k === 'baling'
      ? `Bale ~${plan.balableTonnes}T straw; est. net ₹${plan.netBalingValue.toLocaleString('en-IN')}.`
      : `Compost in ~${plan.compostDays} days (Ready: ${plan.compostReadyDate}).`;

  return (
    <main className="kisanhub-page container">
      <header className="kh-hero">
        <span className="kh-eyebrow">REGENERATIVE FIELD HUB</span>
        <h1>Crop Residue Offtake &amp; Direct Selling</h1>
        <p>Estimate residue volume, compare buyer payouts, or book machinery.</p>
        <div className="kh-tabs">
          {[['overview', 'Overview'], ['buyers', `Buyers (${RESIDUE_BUYERS.length})`]].map(([k, lbl]) => (
            <button key={k} type="button" className={`kh-tab-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{lbl}</button>
          ))}
        </div>
      </header>

      {tab === 'overview' && (
        <section className="kh-panel">
          <div className="kh-panel-head">
            <div><h2>Stubble-to-Value Estimator</h2><p>Estimate volume, sowing window, and top payout.</p></div>
            <button type="button" className="btn-primary btn-sm" onClick={() => setTab('buyers')}>Compare {RESIDUE_BUYERS.length} Buyers</button>
          </div>

          <div className="kh-inputs-grid">
            <label>District
              <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                {DISTRICTS_DATA.map((d) => <option key={d.id} value={d.name}>{d.name}, {d.stateName}</option>)}
              </select>
            </label>
            <label>Harvested Crop
              <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="Paddy / Basmati">Paddy / Basmati Rice</option>
                <option value="Wheat">Wheat</option>
                <option value="Sugarcane">Sugarcane Trash</option>
              </select>
            </label>
            <label>Parcel Area (Acres)<input type="number" min="0.5" step="0.5" value={acres} onChange={(e) => setAcres(e.target.value)} /></label>
            <label>Harvest Date<input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} /></label>
          </div>

          <div className="kh-summary-strip">
            <div><span>RESIDUE VOLUME</span><strong>{plan.totalTonnes} Tonnes ({plan.area} Ac)</strong></div>
            <div><span>HAPPY SEEDER WINDOW</span><strong>{plan.sowingWindow}</strong></div>
            <div><span>TOP NET PAYOUT</span><strong>₹{(buyers[0]?.netPayout || plan.netBalingValue).toLocaleString('en-IN')}</strong></div>
          </div>

          <div className="kh-options-grid">
            {OPTIONS.map((o) => (
              <article key={o.key} className="kh-option-card">
                <div className="kh-option-media"><img src={o.img} alt={o.title} loading="lazy" /><span className="kh-media-tag">{o.tag}</span></div>
                <div className="kh-option-body">
                  <h3>{o.title}</h3>
                  <p>{desc(o.key)}</p>
                  <div className="kh-checklist-box"><strong>Checklist:</strong><ul>{o.checks.map((c) => <li key={c}>{c}</li>)}</ul></div>
                  <button type="button" className="btn-primary btn-sm" onClick={() => navigate('/services', { state: { category: o.nav[0], implement: o.nav[1], acres: String(acres), district } })}>{o.cta}</button>
                </div>
              </article>
            ))}
          </div>

          <div className="kh-actions-row">
            <button type="button" className="btn-primary" onClick={() => addFarmNote({ title: `Stubble Plan: ${crop} (${acres} Ac, ${district})`, detail: `${plan.totalTonnes}T residue.` })}>Save to Vault</button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/consultation', { state: { prefillNote: `Stubble Query (${district}, ${acres} Ac, ${crop}): ${plan.totalTonnes}T.` } })}>Ask Agronomist</button>
          </div>
        </section>
      )}

      {tab === 'buyers' && (
        <section className="kh-panel">
          <div className="kh-buyers-toolbar">
            <div><h2>Residue Buyers</h2><p>Scaled to <strong>{tonnes} Tonnes</strong> ({crop}, {district}).</p></div>
            <div className="kh-role-switch">
              <button type="button" className={roleView === 'seller' ? 'active' : ''} onClick={() => setRoleView('seller')}>Seller View</button>
              <button type="button" className={roleView === 'buyer' ? 'active' : ''} onClick={onSwitchRole}>Buyer Board ({residueDeals.length})</button>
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
                    <div className="kh-buyer-header">
                      <img src={b.imageUrl} alt={b.name} className="kh-buyer-thumb" loading="lazy" />
                      <div><span className="kh-opt-tag">{b.type}</span><h4>{b.name}</h4><span className="kh-dist-pill">{b.distanceKm} km • {b.pickupMode}</span></div>
                    </div>
                    <p className="kh-buyer-cond">{b.condition}</p>
                    <div className="kh-buyer-metrics">
                      <div><span>Rate</span><strong>₹{b.ratePerTonne}/T</strong></div>
                      <div><span>Min</span><strong>{b.minTonnes}T</strong></div>
                      <div><span>Est. Net</span><strong className="kh-payout-val">₹{b.netPayout.toLocaleString('en-IN')}</strong></div>
                    </div>
                    <button type="button" className="btn-primary btn-sm" onClick={() => { setSellBuyer(b); setForm((p) => ({ ...p, tonnes: String(tonnes) })); }}>Request Pickup</button>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="kh-deals-list">
              {residueDeals.length ? residueDeals.map((d) => (
                <div key={d.id} className="kh-deal-row">
                  <div><strong>{d.farmerName} — {d.tonnes}T ({d.crop})</strong><span className="kh-deal-meta">{d.buyerName} • ₹{d.netPayout.toLocaleString('en-IN')} • {d.pickupWindow}</span></div>
                  <select value={d.status} onChange={(e) => updateResidueDealStatus(d.id, e.target.value)}>
                    <option value="Open for Offers">Open for Offers</option>
                    <option value="Pickup Requested">Pickup Requested</option>
                    <option value="Slot Confirmed">Slot Confirmed</option>
                  </select>
                </div>
              )) : <p>No active lots submitted yet.</p>}
            </div>
          )}
        </section>
      )}

      <Modal isOpen={Boolean(sellBuyer)} onClose={() => setSellBuyer(null)} title={sellBuyer ? `Sell to ${sellBuyer.name}` : 'Sell Residue'} maxWidth="500px">
        {sellBuyer && (
          <form onSubmit={onConfirmDeal} className="kh-sell-form">
            <div className="form-row-2">
              <div className="form-group"><label className="form-label">Tonnes</label><input type="number" min="1" step="0.5" className="form-control" value={form.tonnes} onChange={(e) => setForm({ ...form, tonnes: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Pickup Date</label><input type="date" className="form-control" value={form.pickupDate} onChange={(e) => setForm({ ...form, pickupDate: e.target.value })} required /></div>
            </div>
            <div className="form-row-2">
              <div className="form-group"><label className="form-label">Session</label><select className="form-control" value={form.pickupSession} onChange={(e) => setForm({ ...form, pickupSession: e.target.value })}><option>Morning (06:00 - 11:00)</option><option>Afternoon (12:00 - 17:00)</option></select></div>
              <div className="form-group"><label className="form-label">Phone *</label><input type="text" className="form-control" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} required /></div>
            </div>
            <div className="kh-actions-row">
              <button type="submit" className="btn-primary">Confirm Request</button>
              <button type="button" className="btn-secondary" onClick={() => setSellBuyer(null)}>Cancel</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={Boolean(authError)} onClose={() => setAuthError('')} title="Access Required" maxWidth="400px">
        <p style={{ marginBottom: '12px' }}>{authError}</p>
        <button type="button" className="btn-primary" onClick={() => { setAuthError(''); navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub'); }}>Go to Profile</button>
      </Modal>
    </main>
  );
}