import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Profile.css';
import profileData from './profileData.json';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchZoneWeather } from '../utils/zoneWeather';

const ROLES = ['kisan', 'seller', 'consultant', 'service_provider', 'residue_buyer'];
const DEF = profileData.defaultZone || { district: 'Patiala', state: 'Punjab', irrigation: 'Solar Tubewell & Minor Canal Distributary', crops: 'Rabi' };
const ROLE_FIELDS = profileData.roleFields || {};
const fmtRole = (r) => r.replace('_', ' ');

function LandItem({ land }) {
  const zone = (land.district || '').trim();
  const fallback = zone.split(',')[0].trim();
  const [weather, setWeather] = useState({ zone: '', data: null, error: false });

  useEffect(() => {
    if (!zone) return undefined;
    const ctrl = new AbortController();
    fetchZoneWeather(zone, ctrl.signal)
      .then((data) => setWeather({ zone, data, error: false }))
      .catch((e) => e.name !== 'AbortError' && setWeather({ zone, data: null, error: true }));
    return () => ctrl.abort();
  }, [zone, fallback]);

  const currentWeather = weather.zone === zone ? weather : null;
  const badge = !zone
    ? 'Weather: Not found'
    : !currentWeather
      ? 'Weather: Loading...'
      : currentWeather.error
        ? 'Weather N/A'
        : currentWeather.data
          ? `${currentWeather.data.place.toUpperCase()}: ${currentWeather.data.temp}°C · RAIN ${currentWeather.data.rain}MM · WIND ${currentWeather.data.wind}KM/H`
          : `Weather: Not found (${fallback})`;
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

  const toggle = useCallback((k) => setExpanded((p) => ({ ...p, [k]: !p[k] })), []);
  const roles = useMemo(() => (user ? user.roles || (user.role ? [user.role] : ['kisan']) : []), [user]);
  const zoneLabel = `${user?.district || DEF.district}, ${user?.state || DEF.state}`;

  const lands = useMemo(() => (user
    ? (user.plots?.length
      ? user.plots
      : [{ id: 'land-1', name: 'Main Land', district: zoneLabel, acreage: user.landArea || user.landSize || '2.0', irrigation: user.irrigationSource || DEF.irrigation, crops: user.primaryCrops || DEF.crops }])
    : []), [user, zoneLabel]);

  const filterMine = useCallback((list) => (user
    ? list.filter((x) => [x.buyerName, x.farmerName, x.userName, x.ownerName, x.farmerId, x.buyerId, x.sellerId, x.userId].includes(user.name) || [x.farmerId, x.buyerId, x.sellerId, x.userId].includes(user.id) || (!x.farmerId && !x.userId))
    : []), [user]);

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
    updateUserProfile({
      plots: [...lands, {
        id: `land-${Date.now()}`,
        name,
        district: (landForm.district || '').trim() || zoneLabel,
        acreage: String(acreage),
        irrigation: landForm.irrigation.trim() || DEF.irrigation,
        crops: landForm.crops.trim() || 'Seasonal Crops'
      }]
    });
    setLandForm({ name: '', district: '', acreage: '', irrigation: '', crops: '' });
    setAddingLand(false);
    setExpanded((p) => ({ ...p, lands: true }));
    showToast('Land added', 'success');
  }, [landForm, lands, showToast, updateUserProfile, zoneLabel]);

  if (!user) {
    const onAuth = (e) => {
      e.preventDefault();
      setAuthErr('');
      try {
        const logged = authMode === 'signin' ? login(null, authForm) : register('kisan', authForm);
        const uRoles = logged?.roles || (logged?.role ? [logged.role] : ['kisan']);
        if (reqRole && !uRoles.includes(reqRole)) return setAuthErr(`Account lacks "${fmtRole(reqRole)}" access.`);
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

  const sections = [
    {
      key: 'lands',
      title: `Lands (${lands.length})`,
      action: <button type="button" className="simple-secondary btn-sm" onClick={() => { setLandForm((d) => ({ ...d, district: d.district || zoneLabel })); setAddingLand((a) => !a); }}>{addingLand ? 'Cancel' : '+ Add Land'}</button>,
      body: lands.map((l) => <LandItem key={l.id} land={l} />)
    },
    {
      key: 'services',
      title: `Farm Services (${filterMine(serviceBookings).length})`,
      action: <Link to="/services" className="simple-secondary btn-sm">Book Service</Link>,
      body: filterMine(serviceBookings).length
        ? filterMine(serviceBookings).map((b) => (
          <div key={b.id} className="pf-ticket-card">
            <strong>{b.providerName} — {b.implement || b.category}</strong>
            <p className="pf-ticket-card-desc">{b.date} • {b.slotLabel} • {b.acres} Ac • {b.driverMode} • ₹{(b.totalCost || 0).toLocaleString('en-IN')}</p>
            {b.notes && <p className="pf-ticket-card-desc"><strong>Notes:</strong> {b.notes}</p>}
          </div>
        ))
        : <p className="simple-muted">No farm service bookings yet.</p>
    },
    {
      key: 'deals',
      title: `Residue Deals (${filterMine(residueDeals).length})`,
      action: <Link to="/kisan-hub" className="simple-secondary btn-sm">Field Hub</Link>,
      body: filterMine(residueDeals).length
        ? filterMine(residueDeals).map((d) => (
          <div key={d.id} className="pf-ticket-card">
            <strong>{d.tonnes}T ({d.crop}) — {d.buyerName}</strong>
            <p className="pf-ticket-card-desc">{d.pickupWindow} • ₹{(d.netPayout || 0).toLocaleString('en-IN')}</p>
            <select className="pf-status-select" value={d.status} onChange={(e) => { updateResidueDealStatus(d.id, e.target.value); showToast('Deal updated', 'success'); }}>
              {['Open for Offers', 'Pickup Requested', 'Slot Confirmed'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        ))
        : <p className="simple-muted">No residue deals yet.</p>
    },
    {
      key: 'consults',
      title: `Consultations (${filterMine(consultations).length})`,
      action: <Link to="/consultation" className="simple-secondary btn-sm">New</Link>,
      body: filterMine(consultations).length
        ? filterMine(consultations).map((t) => (
          <div key={t.id} className="pf-ticket-card">
            <strong>{t.crop} • {t.status}</strong>
            {t.description && <p className="pf-ticket-card-desc">{t.description}</p>}
            {t.recommendation && <p className="pf-ticket-card-desc"><strong>Advisory:</strong> {t.recommendation}</p>}
          </div>
        ))
        : <p className="simple-muted">No consultations yet.</p>
    }
  ];

  return (
    <div className="profile-page">
      <div className="pf-hero-banner">
        <img src={profileData.heroBg} alt="Farmland banner" className="pf-hero-bg" />
        <div className="pf-hero-overlay" />
        <div className="container pf-hero-content">
          <div className="pf-hero-left">
            <div className="pf-avatar">{user.name?.slice(0, 2).toUpperCase()}</div>
            <div>
              <div className="pf-role-badges">{roles.map((r) => <span key={r} className="pf-role-badge">{fmtRole(r)}</span>)}</div>
              <h1 className="pf-hero-name">{user.name}</h1>
              <p className="pf-hero-location">{zoneLabel}</p>
            </div>
          </div>
          <div className="pf-hero-actions">
            <button type="button" className="simple-secondary" onClick={openEdit}>{editing ? 'Close Edit' : 'Edit Profile'}</button>
            {ROLES.filter((r) => !roles.includes(r)).map((r) => (
              <button key={r} type="button" className="simple-secondary" onClick={() => { setRoleForm({}); setRoleModal(r); }}>+ {fmtRole(r)}</button>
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

        {sections.map((sec) => (
          <section key={sec.key} className="simple-panel">
            <div className="pf-section-row">
              <h3>{sec.title}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                {sec.action}
                <button type="button" className="simple-secondary btn-sm" onClick={() => toggle(sec.key)}>
                  {expanded[sec.key] ? 'Show less' : 'Show more'}
                </button>
              </div>
            </div>
            {sec.key === 'lands' && addingLand && (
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
            {expanded[sec.key] && sec.body}
          </section>
        ))}
      </div>

      {roleModal && (
        <div className="simple-overlay" onClick={() => setRoleModal(null)}>
          <div role="dialog" aria-modal="true" className="edit-modal simple-panel" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-head"><h2>Add {fmtRole(roleModal)}</h2><button type="button" className="dialog-close" onClick={() => setRoleModal(null)}>Close</button></div>
            <form className="simple-form" onSubmit={(e) => { e.preventDefault(); addRoleToUser(roleModal, roleForm); showToast(`Added ${fmtRole(roleModal)} role`, 'success'); setRoleModal(null); }}>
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

