import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Profile.css';
import profileData from './profileData.json';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLES = ['kisan', 'seller', 'consultant', 'service_provider', 'residue_buyer'];
const DEF = profileData.defaultZone || {
  district: 'Patiala',
  state: 'Punjab',
  irrigation: 'Solar Tubewell & Minor Canal Distributary',
  crops: 'Rabi'
};
const ROLE_FIELDS = profileData.roleFields || {};

function LandItem({ land }) {
  const zone = (land.district || '').trim();
  const [w, setW] = useState({ status: zone ? 'loading' : 'empty', place: zone, data: null });

  useEffect(() => {
    if (!zone) return setW({ status: 'empty', place: '', data: null });
    const ctrl = new AbortController();
    const fallback = zone.split(',')[0].trim();
    setW((s) => ({ ...s, status: 'loading', data: null }));

    const findPlace = async (q) => {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&format=json`, { signal: ctrl.signal });
      if (!r.ok) throw new Error();
      return (await r.json())?.results?.[0] || null;
    };

    (async () => {
      try {
        const place = (await findPlace(zone)) || (fallback !== zone ? await findPlace(fallback) : null);
        if (!place) return setW({ status: 'empty', place: fallback, data: null });
        const fr = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,precipitation,wind_speed_10m`, { signal: ctrl.signal });
        if (!fr.ok) throw new Error();
        const f = await fr.json();
        setW(f?.current ? { status: 'ok', place: place.name, data: f.current } : { status: 'empty', place: place.name, data: null });
      } catch (e) {
        if (e.name !== 'AbortError') setW({ status: 'error', place: fallback, data: null });
      }
    })();

    return () => ctrl.abort();
  }, [zone]);

  const badge =
    w.status === 'loading' ? 'Weather: Loading...'
      : w.data ? `${w.place.toUpperCase()}: ${w.data.temperature_2m}°C • RAIN ${w.data.precipitation ?? 0}MM • WIND ${w.data.wind_speed_10m}KM/H`
        : w.status === 'empty' ? `Weather: Not found (${w.place})` : 'Weather N/A';

  return (
    <div className="pf-ticket-card">
      <div className="pf-ticket-card-head">
        <strong>{land.name} <span className="simple-muted">({land.acreage} Ac)</span></strong>
        <span className="pf-role-badge">{badge}</span>
      </div>
      <p className="pf-ticket-card-desc">
        <strong>Zone:</strong> {land.district} | <strong>Irrigation:</strong> {land.irrigation} | <strong>Crops:</strong> {land.crops}
      </p>
    </div>
  );
}

export default function Profile() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reqRole = params.get('role');
  const redirect = params.get('redirect');
  const { currentUser: user, consultations = [], serviceBookings = [], addRoleToUser, updateUserProfile, residueDeals = [], updateResidueDealStatus, login, register, logout } = useAuth();
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState('signin');
  const [authForm, setAuthForm] = useState({});
  const [authErr, setAuthErr] = useState('');
  const [editing, setEditing] = useState(false);
  const [pForm, setPForm] = useState({ name: '', district: '', state: '', primaryCrops: '', irrigationSource: '' });
  const [roleModal, setRoleModal] = useState(null);
  const [roleForm, setRoleForm] = useState({});
  const [addingLand, setAddingLand] = useState(false);
  const [landForm, setLandForm] = useState({ name: '', district: '', acreage: '', irrigation: '', crops: '' });
  const [expanded, setExpanded] = useState({ lands: false, services: false, deals: false, consults: false });

  const toggleSection = useCallback((key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const roles = useMemo(() => (user ? user.roles || (user.role ? [user.role] : ['kisan']) : []), [user]);
  const zoneLabel = `${user?.district || DEF.district}, ${user?.state || DEF.state}`;
  const lands = useMemo(() => (user ? (user.plots?.length ? user.plots : [{ id: 'land-1', name: 'Main Land', district: zoneLabel, acreage: user.landArea || user.landSize || '2.0', irrigation: user.irrigationSource || DEF.irrigation, crops: user.primaryCrops || DEF.crops }]) : []), [user, zoneLabel]);
  const filterMine = useCallback((list) => (user ? list.filter((x) => [x.buyerName, x.farmerName, x.userName, x.ownerName, x.farmerId, x.buyerId, x.sellerId, x.userId].includes(user.name) || [x.farmerId, x.buyerId, x.sellerId, x.userId].includes(user.id) || (!x.farmerId && !x.userId)) : []), [user]);

  const openEdit = useCallback(() => {
    setPForm({ name: user?.name || '', district: user?.district || DEF.district, state: user?.state || DEF.state, primaryCrops: user?.primaryCrops || '', irrigationSource: user?.irrigationSource || '' });
    setEditing(true);
  }, [user]);

  const onSaveProfile = useCallback((e) => {
    e.preventDefault();
    const name = pForm.name.trim(), district = pForm.district.trim(), state = pForm.state.trim();
    if (!name || !district || !state) return showToast('Name, district, and state are required.', 'warning');
    updateUserProfile({ name, district, state, primaryCrops: pForm.primaryCrops.trim(), irrigationSource: pForm.irrigationSource.trim() });
    setEditing(false);
    showToast('Profile updated', 'success');
  }, [pForm, showToast, updateUserProfile]);

  const onSaveLand = useCallback((e) => {
    e.preventDefault();
    const name = landForm.name.trim(), acreage = Number(landForm.acreage);
    if (!name || !Number.isFinite(acreage) || acreage <= 0) return showToast('Enter valid land name and acres.', 'warning');
    updateUserProfile({ plots: [...lands, { id: `land-${Date.now()}`, name, district: (landForm.district || '').trim() || zoneLabel, acreage: String(acreage), irrigation: landForm.irrigation.trim() || DEF.irrigation, crops: landForm.crops.trim() || 'Seasonal Crops' }] });
    setLandForm({ name: '', district: '', acreage: '', irrigation: '', crops: '' });
    setAddingLand(false);
    setExpanded((prev) => ({ ...prev, lands: true }));
    showToast('Land added', 'success');
  }, [landForm, lands, showToast, updateUserProfile, zoneLabel]);

  if (!user) {
    const onAuth = (e) => {
      e.preventDefault();
      setAuthErr('');
      try {
        const logged = authMode === 'signin' ? login(null, authForm) : register('kisan', authForm);
        const uRoles = logged?.roles || (logged?.role ? [logged.role] : ['kisan']);
        if (reqRole && !uRoles.includes(reqRole)) return setAuthErr(`Account lacks "${reqRole.replace('_', ' ')}" access.`);
        if (redirect) navigate(redirect);
      } catch (err) { setAuthErr(err.message); }
    };

    return (
      <div className="profile-page container">
        <section className="simple-panel auth-panel">
          <h2>{authMode === 'signin' ? 'Sign In' : 'Register'}</h2>
          <div className="simple-tabs">
            {['signin', 'register'].map((m) => (
              <button key={m} type="button" className={authMode === m ? 'active' : ''} onClick={() => { setAuthMode(m); setAuthErr(''); }}>
                {m === 'signin' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>
          {authErr && <p role="alert" style={{ color: '#dc2626' }}>{authErr}</p>}
          <form className="simple-form" onSubmit={onAuth}>
            {authMode === 'register' && (
              <>
                <label>Full Name *<input className="form-control" value={authForm.name || ''} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required /></label>
                <label>Primary Crops<input className="form-control" value={authForm.primaryCrops || ''} onChange={(e) => setAuthForm({ ...authForm, primaryCrops: e.target.value })} /></label>
              </>
            )}
            <label>Email / Phone *<input className="form-control" value={authForm.emailOrPhone || ''} onChange={(e) => setAuthForm({ ...authForm, emailOrPhone: e.target.value })} required /></label>
            <label>Password *<input className="form-control" type="password" value={authForm.password || ''} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required /></label>
            <button className="simple-primary" type="submit">{authMode === 'signin' ? 'Sign In' : 'Create Account'}</button>
          </form>
        </section>
      </div>
    );
  }

  const myServices = filterMine(serviceBookings);
  const myDeals = filterMine(residueDeals);
  const myConsults = filterMine(consultations);

  return (
    <div className="profile-page">
      <div className="pf-hero-banner">
        <img src={profileData.heroBg} alt="Farmland banner" className="pf-hero-bg" />
        <div className="pf-hero-overlay" />
        <div className="container pf-hero-content">
          <div className="pf-hero-left">
            <div className="pf-avatar">{user.name?.slice(0, 2).toUpperCase()}</div>
            <div>
              <div className="pf-role-badges">{roles.map((r) => <span key={r} className="pf-role-badge">{r.replace('_', ' ')}</span>)}</div>
              <h1 className="pf-hero-name">{user.name}</h1>
              <p className="pf-hero-location">{zoneLabel}</p>
            </div>
          </div>
          <div className="pf-hero-actions">
            <button type="button" className="simple-secondary" onClick={openEdit}>{editing ? 'Close Edit' : 'Edit Profile'}</button>
            {ROLES.filter((r) => !roles.includes(r)).map((r) => (
              <button key={r} type="button" className="simple-secondary" onClick={() => { setRoleForm({}); setRoleModal(r); }}>+ {r.replace('_', ' ')}</button>
            ))}
            <button type="button" className="pf-signout-btn" onClick={logout}>Sign Out</button>
          </div>
        </div>
      </div>

      <div className="container pf-body">
        {editing && (
          <section className="simple-panel">
            <div className="pf-section-row"><h3>Update Profile</h3><button type="button" className="pf-expand-arrow-btn" onClick={() => setEditing(false)}>Cancel</button></div>
            <form className="simple-form pf-section-body" onSubmit={onSaveProfile}>
              <div className="simple-grid">
                <label>Full Name *<input className="form-control" value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} required /></label>
                <label>Primary Crops<input className="form-control" value={pForm.primaryCrops} onChange={(e) => setPForm({ ...pForm, primaryCrops: e.target.value })} /></label>
              </div>
              <div className="simple-grid">
                <label>District *<input className="form-control" value={pForm.district} onChange={(e) => setPForm({ ...pForm, district: e.target.value })} required /></label>
                <label>State *<input className="form-control" value={pForm.state} onChange={(e) => setPForm({ ...pForm, state: e.target.value })} required /></label>
              </div>
              <label>Irrigation Source<input className="form-control" value={pForm.irrigationSource} onChange={(e) => setPForm({ ...pForm, irrigationSource: e.target.value })} /></label>
              <button type="submit" className="simple-primary btn-sm">Save Changes</button>
            </form>
          </section>
        )}

        <section className="simple-panel">
          <div className="pf-section-row">
            <h3>Lands ({lands.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="simple-secondary btn-sm" onClick={() => { setLandForm((d) => ({ ...d, district: d.district || zoneLabel })); setAddingLand((a) => !a); }}>
                {addingLand ? 'Cancel' : '+ Add Land'}
              </button>
              <button type="button" className="simple-secondary btn-sm" onClick={() => toggleSection('lands')}>
                {expanded.lands ? 'Show less' : 'Show more'}
              </button>
            </div>
          </div>
          {addingLand && (
            <form className="simple-form pf-new-plot-form" onSubmit={onSaveLand}>
              <div className="simple-grid">
                <label>Name *<input className="form-control" value={landForm.name} onChange={(e) => setLandForm({ ...landForm, name: e.target.value })} required /></label>
                <label>Location / District *<input className="form-control" value={landForm.district} onChange={(e) => setLandForm({ ...landForm, district: e.target.value })} required /></label>
              </div>
              <div className="simple-grid">
                <label>Acres *<input className="form-control" type="number" step="0.1" min="0.1" value={landForm.acreage} onChange={(e) => setLandForm({ ...landForm, acreage: e.target.value })} required /></label>
                <label>Irrigation<input className="form-control" value={landForm.irrigation} onChange={(e) => setLandForm({ ...landForm, irrigation: e.target.value })} /></label>
              </div>
              <label>Crops<input className="form-control" value={landForm.crops} onChange={(e) => setLandForm({ ...landForm, crops: e.target.value })} /></label>
              <button type="submit" className="simple-primary btn-sm">Save Land</button>
            </form>
          )}
          {expanded.lands && lands.map((l) => <LandItem key={l.id} land={l} />)}
        </section>

        <section className="simple-panel">
          <div className="pf-section-row">
            <h3>Farm Services ({myServices.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link to="/services" className="simple-secondary btn-sm">Book Service</Link>
              <button type="button" className="simple-secondary btn-sm" onClick={() => toggleSection('services')}>
                {expanded.services ? 'Show less' : 'Show more'}
              </button>
            </div>
          </div>
          {expanded.services && (myServices.length ? myServices.map((b) => (
            <div key={b.id} className="pf-ticket-card">
              <strong>{b.providerName} — {b.implement || b.category}</strong>
              <p className="pf-ticket-card-desc">
                {b.date} • {b.slotLabel} • {b.acres} Ac • {b.driverMode} • ₹{(b.totalCost || 0).toLocaleString('en-IN')}
              </p>
              {b.notes && <p className="pf-ticket-card-desc"><strong>Notes:</strong> {b.notes}</p>}
            </div>
          )) : <p className="simple-muted">No farm service bookings yet.</p>)}
        </section>

        <section className="simple-panel">
          <div className="pf-section-row">
            <h3>Residue Deals ({myDeals.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link to="/kisan-hub" className="simple-secondary btn-sm">Field Hub</Link>
              <button type="button" className="simple-secondary btn-sm" onClick={() => toggleSection('deals')}>
                {expanded.deals ? 'Show less' : 'Show more'}
              </button>
            </div>
          </div>
          {expanded.deals && (myDeals.length ? myDeals.map((d) => (
            <div key={d.id} className="pf-ticket-card">
              <strong>{d.tonnes}T ({d.crop}) — {d.buyerName}</strong>
              <p className="pf-ticket-card-desc">{d.pickupWindow} • ₹{(d.netPayout || 0).toLocaleString('en-IN')}</p>
              <select className="pf-status-select" value={d.status} onChange={(e) => { updateResidueDealStatus(d.id, e.target.value); showToast('Deal updated', 'success'); }}>
                {['Open for Offers', 'Pickup Requested', 'Slot Confirmed'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )) : <p className="simple-muted">No residue deals yet.</p>)}
        </section>

        <section className="simple-panel">
          <div className="pf-section-row">
            <h3>Consultations ({myConsults.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link to="/consultation" className="simple-secondary btn-sm">New</Link>
              <button type="button" className="simple-secondary btn-sm" onClick={() => toggleSection('consults')}>
                {expanded.consults ? 'Show less' : 'Show more'}
              </button>
            </div>
          </div>
          {expanded.consults && (myConsults.length ? myConsults.map((t) => (
            <div key={t.id} className="pf-ticket-card">
              <strong>{t.crop} • {t.status}</strong>
              {t.description && <p className="pf-ticket-card-desc">{t.description}</p>}
              {t.recommendation && <p className="pf-ticket-card-desc"><strong>Advisory:</strong> {t.recommendation}</p>}
            </div>
          )) : <p className="simple-muted">No consultations yet.</p>)}
        </section>
      </div>

      {roleModal && (
        <div className="simple-overlay" onClick={() => setRoleModal(null)}>
          <div role="dialog" aria-modal="true" className="edit-modal simple-panel" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-head"><h2>Add {roleModal.replace('_', ' ')}</h2><button type="button" className="dialog-close" onClick={() => setRoleModal(null)}>Close</button></div>
            <form className="simple-form" onSubmit={(e) => { e.preventDefault(); addRoleToUser(roleModal, roleForm); showToast(`Added ${roleModal.replace('_', ' ')} role`, 'success'); setRoleModal(null); }}>
              {(ROLE_FIELDS[roleModal] || []).map(([key, label, type = 'text']) => (
                <label key={key}>{label}<input className="form-control" type={type} step={type === 'number' ? '0.1' : undefined} min={type === 'number' ? '0.1' : undefined} value={roleForm[key] || ''} onChange={(e) => setRoleForm({ ...roleForm, [key]: e.target.value })} required={label.endsWith('*')} /></label>
              ))}
              <button type="submit" className="simple-primary">Save</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}