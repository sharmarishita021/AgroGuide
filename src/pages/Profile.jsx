import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Profile.css';
import profileData from './profileData.json';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const { heroBg } = profileData;
const ROLES = ['kisan', 'seller', 'consultant', 'service_provider', 'residue_buyer'];
const COORDS = {
  Ludhiana: { lat: 30.901, lon: 75.8573 },
  Amritsar: { lat: 31.634, lon: 74.8723 },
  Patiala: { lat: 30.3398, lon: 76.3869 },
  Bathinda: { lat: 30.211, lon: 74.9455 }
};

const ROLE_FIELDS = {
  kisan: [['landArea', 'Acres *', 'number'], ['primaryCrops', 'Primary Crops *'], ['irrigationSource', 'Irrigation']],
  seller: [['businessName', 'Business Name *'], ['category', 'Category *'], ['pickupAddress', 'Pickup Address *'], ['licenseGstId', 'License / GST ID *']],
  consultant: [['designation', 'Designation *'], ['institution', 'Institution *'], ['specializations', 'Specialties *']],
  service_provider: [['hubName', 'Hub Name *'], ['fleetCategory', 'Category *'], ['chcLicenseId', 'Reg ID *']],
  residue_buyer: [['facilityName', 'Facility Name *'], ['buyerCategory', 'Category *'], ['facilityCode', 'Code *']]
};

const PILL_STYLE = {
  padding: '3px 10px',
  borderRadius: '999px',
  background: '#ecfdf5',
  border: '1px solid #10b981',
  color: '#065f46',
  fontSize: '0.78rem',
  fontWeight: 600
};

function Card({ title, action, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="simple-panel">
      <div className="pf-section-row">
        <h3>{title}</h3>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {action}
          <button type="button" className="pf-expand-arrow-btn" onClick={() => setOpen((o) => !o)}>
            {open ? 'See less' : 'See more'}
          </button>
        </div>
      </div>
      {open && <div className="pf-section-body">{children}</div>}
    </section>
  );
}

function SubCard({ title, meta, right, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pf-ticket-card">
      <div className="pf-ticket-card-head">
        <div>
          <strong>{title}</strong>
          {meta && <span className="simple-muted" style={{ marginLeft: '8px' }}>{meta}</span>}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {right}
          <button type="button" className="pf-expand-arrow-btn" onClick={() => setOpen((o) => !o)}>
            {open ? 'See less' : 'See more'}
          </button>
        </div>
      </div>
      {open && <div className="pf-ticket-expanded">{children}</div>}
    </div>
  );
}

function LandItem({ land }) {
  const zone = Object.keys(COORDS).find((d) => (land.district || '').toLowerCase().includes(d.toLowerCase())) || 'Ludhiana';
  const [w, setW] = useState(null);

  useEffect(() => {
    let active = true;
    const { lat, lon } = COORDS[zone];
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,wind_speed_10m`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => active && setW(d.current || null))
      .catch(() => active && setW(false));
    return () => { active = false; };
  }, [zone]);

  const badge = w === null ? 'Weather: ...' : w ? `Open-Meteo: ${w.temperature_2m}°C • Rain ${w.precipitation ?? 0}mm • Wind ${w.wind_speed_10m}km/h` : 'Weather N/A';

  return (
    <SubCard title={land.name} meta={`${land.acreage} Ac`} right={<span style={PILL_STYLE}>{badge}</span>}>
      <p className="pf-ticket-card-desc"><strong>Zone:</strong> {land.district} | <strong>Irrigation:</strong> {land.irrigation}</p>
      <p className="pf-ticket-card-desc"><strong>Crops:</strong> {land.crops}</p>
      {w && <p className="pf-ticket-card-desc" style={{ ...PILL_STYLE, borderRadius: '8px', marginTop: '6px' }}>
        Live Open-Meteo ({zone}): {w.temperature_2m} °C • Rain {w.precipitation ?? 0} mm • Wind {w.wind_speed_10m} km/h
      </p>}
    </SubCard>
  );
}

export default function Profile() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reqRole = params.get('role');
  const redirect = params.get('redirect');

  const { currentUser: user, consultations, orders, updateOrderStatus, addRoleToUser, updateUserProfile, residueDeals, updateResidueDealStatus, login, register, logout } = useAuth();
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState('signin');
  const [authForm, setAuthForm] = useState({});
  const [authErr, setAuthErr] = useState('');
  const [addingRole, setAddingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({});
  const [addingLand, setAddingLand] = useState(false);
  const [landDraft, setLandDraft] = useState({ name: '', acreage: '', irrigation: '', crops: '' });

  if (!user) {
    const onAuth = (e) => {
      e.preventDefault();
      setAuthErr('');
      try {
        if (authMode === 'signin') {
          const logged = login(null, authForm);
          const uRoles = logged?.roles || [logged?.role];
          if (reqRole && !uRoles.includes(reqRole)) return setAuthErr(`Account lacks "${reqRole.replace('_', ' ')}" access.`);
          if (redirect) navigate(redirect);
        } else register('kisan', authForm);
      } catch (err) { setAuthErr(err.message); }
    };

    return (
      <div className="profile-page container">
        <section className="simple-panel auth-panel">
          <h2>{authMode === 'signin' ? 'Sign In' : 'Register'}</h2>
          <div className="simple-tabs">
            {['signin', 'register'].map((m) => (
              <button key={m} type="button" className={authMode === m ? 'active' : ''} onClick={() => setAuthMode(m)}>{m === 'signin' ? 'Sign In' : 'Register'}</button>
            ))}
          </div>
          {authErr && <p style={{ color: '#dc2626', fontSize: '0.88rem' }}>{authErr}</p>}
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

  const roles = user.roles || ['kisan'];
  const zoneLabel = `${user.district || 'Ludhiana'}, ${user.state || 'Punjab'}`;
  const lands = user.plots?.length ? user.plots : [{ id: 'land-1', name: 'Main Land', district: zoneLabel, acreage: user.landArea || user.landSize || '45', irrigation: user.irrigationSource || 'Solar Tubewell & Canal', crops: user.primaryCrops || 'Wheat & Paddy' }];
  const myOrders = orders.filter((o) => [o.buyerName, o.farmerName].includes(user.name) || [o.buyerId, o.sellerId].includes(user.id));
  const asClient = consultations.filter((t) => (t.farmerId === user.id || t.farmerName === user.name || !t.farmerId) && t.assignedConsultantId !== user.id && t.assignedConsultant !== user.name);
  const asConsultant = consultations.filter((t) => t.assignedConsultantId === user.id || t.assignedConsultant === user.name);

  const saveLand = (e) => {
    e.preventDefault();
    if (!landDraft.name.trim() || Number(landDraft.acreage) <= 0) return showToast('Enter valid land name and acres.', 'warning');
    updateUserProfile({ plots: [...lands, { id: `land-${Date.now()}`, name: landDraft.name.trim(), district: zoneLabel, acreage: landDraft.acreage, irrigation: landDraft.irrigation || 'Canal & Tubewell', crops: landDraft.crops || 'Seasonal Crops' }] });
    setLandDraft({ name: '', acreage: '', irrigation: '', crops: '' });
    setAddingLand(false);
    showToast('Land added', 'success');
  };

  return (
    <div className="profile-page">
      <div className="pf-hero-banner">
        <img src={heroBg} alt="Farmland banner" className="pf-hero-bg" />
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
            {ROLES.filter((r) => !roles.includes(r)).map((r) => (
              <button key={r} type="button" className="simple-secondary" onClick={() => { setRoleForm({}); setAddingRole(r); }}>+ {r.replace('_', ' ')}</button>
            ))}
            <button type="button" className="pf-signout-btn" onClick={logout}>Sign Out</button>
          </div>
        </div>
      </div>

      <div className="container pf-body">
        {reqRole && !roles.includes(reqRole) && (
          <div className="pf-access-banner">
            <span>Requires <strong>{reqRole.replace('_', ' ')}</strong> role.</span>
            <button type="button" className="simple-primary btn-sm" onClick={() => setAddingRole(reqRole)}>Add Role</button>
          </div>
        )}
        {reqRole && roles.includes(reqRole) && redirect && (
          <div className="pf-access-banner granted">
            <span>Access granted for <strong>{reqRole.replace('_', ' ')}</strong>.</span>
            <button type="button" className="simple-primary btn-sm" onClick={() => navigate(redirect)}>Continue</button>
          </div>
        )}

        <Card title="Lands" defaultOpen action={<button type="button" className="simple-secondary btn-sm" onClick={() => setAddingLand((a) => !a)}>{addingLand ? 'Cancel' : '+ Add Land'}</button>}>
          {addingLand && (
            <form className="simple-form pf-new-plot-form" onSubmit={saveLand}>
              <div className="simple-grid">
                <label>Name *<input className="form-control" value={landDraft.name} onChange={(e) => setLandDraft({ ...landDraft, name: e.target.value })} required /></label>
                <label>Acres *<input className="form-control" type="number" step="0.1" min="0.1" value={landDraft.acreage} onChange={(e) => setLandDraft({ ...landDraft, acreage: e.target.value })} required /></label>
              </div>
              <div className="simple-grid">
                <label>Irrigation<input className="form-control" value={landDraft.irrigation} onChange={(e) => setLandDraft({ ...landDraft, irrigation: e.target.value })} /></label>
                <label>Crops<input className="form-control" value={landDraft.crops} onChange={(e) => setLandDraft({ ...landDraft, crops: e.target.value })} /></label>
              </div>
              <button type="submit" className="simple-primary btn-sm">Save Land</button>
            </form>
          )}
          {lands.map((l) => <LandItem key={l.id} land={l} />)}
        </Card>

        <Card title="Orders from Market (Buying & Selling)" action={<Link to="/marketplace" className="simple-secondary btn-sm">Marketplace</Link>}>
          {myOrders.length ? myOrders.map((o) => {
            const selling = o.farmerName === user.name || o.sellerId === user.id;
            return (
              <SubCard key={o.id} title={`${selling ? 'Sold' : 'Bought'}: ${o.productTitle}`} meta={o.status}>
                <p className="pf-ticket-card-desc"><strong>Buyer:</strong> {o.buyerName || user.name} | <strong>Seller:</strong> {o.farmerName || 'Farm Seller'}</p>
                <p className="pf-ticket-card-desc"><strong>Qty / Total:</strong> {o.quantity} {o.unit} • ₹{(o.totalAmount || 0).toLocaleString('en-IN')}</p>
                {selling && updateOrderStatus && (
                  <select className="pf-status-select" value={o.status} onChange={(e) => { updateOrderStatus(o.id, e.target.value); showToast(`Order ${o.id} updated`, 'success'); }}>
                    {['Placed', 'Confirmed', 'Dispatched to Mandi Hub', 'Delivered'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                )}
              </SubCard>
            );
          }) : <p className="simple-muted">No market orders yet.</p>}
        </Card>

        <Card title="Sold or Bought Residue" action={<Link to="/kisan-hub" className="simple-secondary btn-sm">Field Hub</Link>}>
          {residueDeals.length ? residueDeals.map((d) => {
            const bought = d.buyerName === user.name || d.type === 'bought';
            return (
              <SubCard key={d.id} title={`${bought ? 'Bought' : 'Sold'}: ${d.tonnes}T (${d.crop})`} meta={d.status}>
                <p className="pf-ticket-card-desc"><strong>Buyer:</strong> {d.buyerName || 'Residue Buyer'} | <strong>Grower:</strong> {d.farmerName || user.name}</p>
                <p className="pf-ticket-card-desc"><strong>Pickup:</strong> {d.pickupWindow} • ₹{(d.netPayout || 0).toLocaleString('en-IN')}</p>
                <select className="pf-status-select" value={d.status} onChange={(e) => { updateResidueDealStatus(d.id, e.target.value); showToast('Residue deal updated', 'success'); }}>
                  {['Open for Offers', 'Pickup Requested', 'Slot Confirmed'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </SubCard>
            );
          }) : <p className="simple-muted">No sold or bought residue records yet.</p>}
        </Card>

        <Card title={roles.includes('consultant') ? 'Consultations (As Client)' : 'Consultations'} action={<Link to="/consultation" className="simple-secondary btn-sm">New</Link>}>
          {asClient.length ? asClient.map((t) => (
            <SubCard key={t.id} title={`${t.crop}${t.tier ? ` • ${t.tier}` : ''}`} meta={t.status}>
              {t.assignedConsultant && <p className="pf-ticket-card-desc"><strong>Consultant:</strong> {t.assignedConsultant}</p>}
              {t.description && <p className="pf-ticket-card-desc"><strong>Details:</strong> {t.description}</p>}
              {t.recommendation && <p className="pf-ticket-card-desc"><strong>Advisory:</strong> {t.recommendation}</p>}
            </SubCard>
          )) : <p className="simple-muted">No client consultations yet.</p>}
        </Card>

        {roles.includes('consultant') && (
          <Card title="Consultations (As Consultant)">
            {asConsultant.length ? asConsultant.map((t) => (
              <SubCard key={t.id} title={`${t.crop}${t.tier ? ` • ${t.tier}` : ''}`} meta={t.status}>
                {t.farmerName && <p className="pf-ticket-card-desc"><strong>Farmer:</strong> {t.farmerName}</p>}
                {t.description && <p className="pf-ticket-card-desc"><strong>Details:</strong> {t.description}</p>}
                {t.recommendation && <p className="pf-ticket-card-desc"><strong>Advisory:</strong> {t.recommendation}</p>}
              </SubCard>
            )) : <p className="simple-muted">No assigned consultant cases yet.</p>}
          </Card>
        )}
      </div>

      {addingRole && (
        <div className="simple-overlay" onClick={() => setAddingRole(null)}>
          <div className="edit-modal simple-panel" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-head">
              <h2>Add {addingRole.replace('_', ' ')}</h2>
              <button type="button" className="dialog-close" onClick={() => setAddingRole(null)}>Close</button>
            </div>
            <form className="simple-form" onSubmit={(e) => { e.preventDefault(); addRoleToUser(addingRole, roleForm); showToast(`Added ${addingRole.replace('_', ' ')} role`, 'success'); setAddingRole(null); }}>
              {(ROLE_FIELDS[addingRole] || []).map(([key, label, type = 'text']) => (
                <label key={key}>{label}<input className="form-control" type={type} step={type === 'number' ? '0.1' : undefined} min={type === 'number' ? '0.1' : undefined} value={roleForm[key] || ''} onChange={(e) => setRoleForm({ ...roleForm, [key]: e.target.value })} required={label.endsWith('*')} /></label>
              ))}
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                <button type="submit" className="simple-primary">Save</button>
                <button type="button" className="simple-secondary" onClick={() => setAddingRole(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}