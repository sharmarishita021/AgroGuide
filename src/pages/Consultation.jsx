import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Consultation.css';
import data from './consultationData.json';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchZoneWeather } from '../utils/zoneWeather';

const {
  heroImg,
  problemCategories: [ALL_CAT, ...cats] = ['All'],
  commodityCrops: [ALL_CROP, ...crops] = ['All'],
  urgencyTiers = [],
  advisoryTiers = [],
  growthStages = [],
  symptomOptions = [],
  defaultConsultants = []
} = data;

const problemCategories = [ALL_CAT, ...cats];
const commodityCrops = [ALL_CROP, ...crops];
const DONE = ['Advisory Dispatched', 'Report Ready', 'Follow-Up Due', 'Resolved', 'Declined'];

function ZoneWeatherBadge({ zone }) {
  const [result, setResult] = useState({ zone: '', info: null });
  const cleanZone = (zone || '').trim();

  useEffect(() => {
    if (!cleanZone) return undefined;

    const ctrl = new AbortController();
    
    fetchZoneWeather(cleanZone, ctrl.signal)
      .then((info) => setResult({ zone: cleanZone, info }))
      .catch((e) => e.name !== 'AbortError' && setResult({ zone: cleanZone, info: null }));
    return () => ctrl.abort();
  }, [cleanZone]);

  const info = result.zone === cleanZone ? result.info : null;
  if (!info) return null;
  return (
    <span className="pf-role-badge">
      {info.place.toUpperCase()}: {info.temp}°C • RAIN {info.rain}MM • WIND {info.wind}KM/H
    </span>
  );
}

export default function Consultation({ consultantView = false }) {
  const navigate = useNavigate();
  const { state: navState } = useLocation();
  const { currentUser, consultations = [], recordConsultation, acceptConsultation, declineConsultation, respondToConsultation } = useAuth();
  const { showToast } = useToast();

  const defDistrict = currentUser?.district || 'Jaipur';
  const defState = currentUser?.state || 'Rajasthan';

  const [mode, setMode] = useState(consultantView ? 'workbench' : 'farmer');
  const [tier, setTier] = useState(advisoryTiers[0] || null);
  const [filter, setFilter] = useState({ category: ALL_CAT, crop: ALL_CROP, urgency: urgencyTiers[0] || '' });
  const [consultant, setConsultant] = useState(null);
  const [replyId, setReplyId] = useState(null);
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState('');
  const [req, setReq] = useState({
    farmerName: currentUser?.name || '',
    district: defDistrict,
    state: defState,
    crop: currentUser?.primaryCrops || '',
    acres: currentUser?.landArea || currentUser?.landSize || '2',
    tier: advisoryTiers[0]?.name || 'Quick Crop-Issue Triage',
    growthStage: growthStages[1] || growthStages[0] || 'Vegetative',
    symptoms: [],
    description: navState?.prefillNote || ''
  });

  const replyRef = useRef(null);
  useEffect(() => {
    if (replyId) replyRef.current?.focus();
  }, [replyId]);

  const consultants = useMemo(
    () =>
      defaultConsultants.filter((c) => {
        const catOk = filter.category === ALL_CAT || (c.specialties || []).some((s) => s.toLowerCase().includes(filter.category.toLowerCase()));
        const cropOk = filter.crop === ALL_CROP || (c.cropsSpecialized || []).some((cr) => cr.toLowerCase().includes(filter.crop.split('(')[0].trim().toLowerCase()));
        return catOk && cropOk;
      }),
    [filter.category, filter.crop]
  );

  const { pending, resolved } = useMemo(() => {
    const mine = consultations.filter(
      (t) =>
        t.assignedConsultantId === currentUser?.id ||
        t.assignedConsultant === currentUser?.name ||
        (!t.assignedConsultantId && ['Pending Review', 'Submitted', 'Scientist Assigned'].includes(t.status))
    );
    return {
      pending: mine.filter((t) => !DONE.includes(t.status)),
      resolved: mine.filter((t) => DONE.includes(t.status))
    };
  }, [consultations, currentUser?.id, currentUser?.name]);

  const urgent = filter.urgency.toLowerCase().includes('high') || req.symptoms.length >= 2;
  const toggleSymptom = useCallback((sym) => setReq((p) => ({ ...p, symptoms: p.symptoms.includes(sym) ? p.symptoms.filter((s) => s !== sym) : [...p.symptoms, sym] })), []);

  const switchMode = useCallback(() => {
    if (mode === 'workbench') return setMode('farmer');
    if (!currentUser) return navigate('/profile?role=consultant&redirect=%2Fconsultation');
    const roles = currentUser.roles || (currentUser.role ? [currentUser.role] : []);
    if (!roles.includes('consultant')) return setNotice('Register as a Consultant in your Profile first.');
    setMode('workbench');
  }, [currentUser, mode, navigate]);

  const onSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!consultant || !req.description.trim()) return;
      recordConsultation({
        ...req,
        district: (req.district || '').trim() || defDistrict,
        state: (req.state || '').trim() || defState,
        description: req.description.trim(),
        farmerName: req.farmerName.trim() || currentUser?.name || 'Kisan Grower',
        farmerId: currentUser?.id,
        category: filter.category !== ALL_CAT ? filter.category : tier?.specialty || '',
        urgency: filter.urgency,
        assignedConsultant: consultant.name,
        assignedConsultantId: consultant.id
      });
      setConsultant(null);
      setReq((p) => ({ ...p, symptoms: [], description: '' }));
      showToast('Consultation ticket created.', 'success');
    },
    [consultant, currentUser?.id, currentUser?.name, defDistrict, defState, filter.category, filter.urgency, recordConsultation, req, showToast, tier?.specialty]
  );

  const rawDistrict = (req.district || '').trim();
  const caseZone = !rawDistrict || rawDistrict.includes(',') || !req.state ? rawDistrict : `${rawDistrict}, ${req.state}`;

  return (
    <main className="consultation-page">
      <div className="consult-banner">
        <img src={heroImg} alt="Agricultural research field" className="consult-banner-img" />
        <div className="container consult-banner-container">
          <div className="consult-banner-text">
            <h1 className="consult-banner-title">{mode === 'workbench' ? 'Consultant Workbench' : 'Agronomy Consultation'}</h1>
            <p className="consult-banner-sub">{mode === 'workbench' ? 'Review active cases and issue advisories.' : 'Filter specialists and submit structured crop cases.'}</p>
          </div>
        </div>
      </div>

      <div className="container consult-body">
        <div className="consult-mode-bar">
          <button type="button" className={mode === 'workbench' ? 'simple-secondary' : 'simple-primary'} onClick={switchMode}>
            {mode === 'workbench' ? 'Farmer View' : `Consultant Workbench (${pending.length})`}
          </button>
        </div>

        {mode === 'workbench' ? (
          <div className="consultant-queue">
            {[['Active & Pending Cases', pending], ['Resolved & Follow-Up', resolved]].map(([title, list]) => (
              <section key={title} className="simple-panel">
                <div className="cq-panel-header"><h2>{title} ({list.length})</h2></div>
                <div className="cq-panel-content">
                  {list.length ? list.map((t) => (
                    <article key={t.id} className="cq-ticket-card">
                      <div className="cq-ticket-top">
                        <strong>{t.farmerName} — {t.crop} ({t.acres} Acres)</strong>
                        <ZoneWeatherBadge zone={t.state && !(t.district || '').includes(',') ? `${t.district}, ${t.state}` : t.district || defDistrict} />
                        <span className="cq-status">{t.status}</span>
                      </div>
                      <p className="cq-ticket-desc">{t.description}</p>
                      {t.recommendation && <div className="cq-advisory-box"><strong>Advisory:</strong> {t.recommendation}</div>}
                      {!DONE.includes(t.status) && (
                        <div className="cq-ticket-actions">
                          {['Pending Review', 'Submitted'].includes(t.status) && currentUser && (
                            <>
                              <button type="button" className="simple-primary btn-sm" onClick={() => acceptConsultation(t.id, currentUser.name, currentUser.id)}>Assign to Me</button>
                              <button type="button" className="simple-secondary btn-sm" onClick={() => declineConsultation(t.id)}>Decline</button>
                            </>
                          )}
                          {replyId === t.id ? (
                            <div className="cq-reply-form">
                              <textarea ref={replyRef} className="form-control" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write agronomic guidance..." />
                              <button type="button" className="simple-primary btn-sm" disabled={!currentUser || !reply.trim()} onClick={() => { respondToConsultation(t.id, reply.trim(), currentUser.id, currentUser.name); setReplyId(null); setReply(''); showToast('Advisory issued.', 'success'); }}>Issue Advisory</button>
                            </div>
                          ) : (
                            <button type="button" className="simple-primary btn-sm" onClick={() => { setReplyId(t.id); setReply(''); }}>Write Advisory</button>
                          )}
                        </div>
                      )}
                    </article>
                  )) : <p className="simple-muted">No cases in this queue.</p>}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <>
            <div className="cs-tiers-grid">
              {advisoryTiers.map((item) => (
                <button key={item.id} type="button" className={`cs-tier-card ${tier?.id === item.id ? 'active' : ''}`} onClick={() => { setTier(item); setReq((p) => ({ ...p, tier: item.name })); setFilter((p) => ({ ...p, category: item.specialty || ALL_CAT })); }}>
                  <div className="cs-tier-top"><span>{item.price}</span><span>{item.turnaround}</span></div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                </button>
              ))}
            </div>

            <div className="consult-layout">
              <aside className="consult-filter">
                {[['Specialty', 'category', problemCategories], ['Target Crop', 'crop', commodityCrops], ['Urgency', 'urgency', urgencyTiers]].map(([label, key, opts]) => (
                  <label key={key}>{label}<select className="form-control" value={filter[key]} onChange={(e) => setFilter((p) => ({ ...p, [key]: e.target.value }))}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>
                ))}
                {urgent && <a href="tel:18001801551" className="cs-helpline-btn full">Urgent: Call 1800-180-1551</a>}
              </aside>

              <div className="consult-results">
                <h2>Agronomists ({consultants.length})</h2>
                {consultants.length ? consultants.map((c) => (
                  <article key={c.id} className="cc-card">
                    <img src={c.image} alt={c.name} className="cc-card-img" />
                    <div className="cc-card-body">
                      <div><strong className="cc-card-name">{c.name}</strong><p className="cc-card-role">{c.designation} • {c.district}</p></div>
                      <button type="button" className="cc-card-btn" onClick={() => { setReq((p) => ({ ...p, farmerName: p.farmerName || currentUser?.name || '', district: p.district || defDistrict, state: p.state || defState, tier: tier?.name || p.tier })); setConsultant(c); }}>Open Case</button>
                    </div>
                  </article>
                )) : <p className="simple-muted">No agronomists match these filters.</p>}
              </div>
            </div>
          </>
        )}
      </div>

      {consultant && (
        <div className="simple-overlay" onClick={() => setConsultant(null)}>
          <section role="dialog" aria-modal="true" className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="dialog-close" onClick={() => setConsultant(null)}>Close</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2>Open Case with {consultant.name}</h2>
              <ZoneWeatherBadge zone={caseZone} />
            </div>

            <form className="simple-form" onSubmit={onSubmit}>
              <div className="simple-grid">
                <label>Name<input className="form-control" value={req.farmerName} onChange={(e) => setReq((p) => ({ ...p, farmerName: e.target.value }))} required /></label>
                <label>District<input className="form-control" value={req.district} onChange={(e) => setReq((p) => ({ ...p, district: e.target.value }))} placeholder="e.g. Jaipur or Ludhiana" required /></label>
              </div>
              <div className="simple-grid">
                <label>Acres<input className="form-control" type="number" min="0.1" step="0.1" value={req.acres} onChange={(e) => setReq((p) => ({ ...p, acres: e.target.value }))} required /></label>
                <label>Crop<input className="form-control" value={req.crop} onChange={(e) => setReq((p) => ({ ...p, crop: e.target.value }))} required /></label>
              </div>
              <div className="cs-sym-grid">
                {symptomOptions.map((sym) => (
                  <button key={sym} type="button" className={`cs-sym-pill ${req.symptoms.includes(sym) ? 'selected' : ''}`} onClick={() => toggleSymptom(sym)}>{sym}</button>
                ))}
              </div>
              <label>Field Notes<textarea className="form-control" rows={3} value={req.description} onChange={(e) => setReq((p) => ({ ...p, description: e.target.value }))} required /></label>
              <button type="submit" className="simple-primary">Submit Case</button>
            </form>
          </section>
        </div>
      )}

      {notice && (
        <div className="simple-overlay" onClick={() => setNotice('')}>
          <div role="dialog" aria-modal="true" className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()}>
            <p>{notice}</p>
            <button type="button" className="simple-primary" onClick={() => navigate('/profile?role=consultant&redirect=%2Fconsultation')}>Go to Profile</button>
          </div>
        </div>
      )}
    </main>
  );
}
