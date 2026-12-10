import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Consultation.css';
import data from './consultationData.json';
import { useAuth } from '../context/AuthContext';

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

export default function Consultation({ consultantView = false }) {
  const navigate = useNavigate();
  const { state: navState } = useLocation();
  const {
    currentUser, consultations = [], recordConsultation,
    acceptConsultation, declineConsultation, respondToConsultation
  } = useAuth();

  const district = currentUser?.district || 'Ludhiana';
  const state = currentUser?.state || 'Punjab';

  const [mode, setMode] = useState(consultantView ? 'workbench' : 'farmer');
  const [tier, setTier] = useState(advisoryTiers[0] || null);
  const [filter, setFilter] = useState({ category: ALL_CAT, crop: ALL_CROP, urgency: urgencyTiers[0] || '' });
  const [consultant, setConsultant] = useState(null);
  const [replyId, setReplyId] = useState(null);
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState(null);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const [req, setReq] = useState(() => ({
    farmerName: currentUser?.name || '', district, state,
    crop: currentUser?.primaryCrops || '',
    acres: currentUser?.landArea || currentUser?.landSize || '4.5',
    tier: advisoryTiers[0]?.name || 'Quick Crop-Issue Triage',
    growthStage: growthStages[1] || growthStages[0] || 'Vegetative',
    symptoms: [], description: navState?.prefillNote || ''
  }));

  useEffect(() => () => clearTimeout(timer.current), []);

  const notify = (message, type = 'info') => {
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), 3000);
  };

  const setField = (k, v) => setReq((p) => ({ ...p, [k]: v }));

  const consultants = useMemo(() => defaultConsultants.filter((c) => {
    const catOk = filter.category === ALL_CAT || (c.specialties || []).some((s) => s.toLowerCase().includes(filter.category.toLowerCase()));
    const cropOk = filter.crop === ALL_CROP || (c.cropsSpecialized || []).some((cr) => cr.toLowerCase().includes(filter.crop.split('(')[0].trim().toLowerCase()));
    return catOk && cropOk;
  }), [filter.category, filter.crop]);

  const { pending, resolved } = useMemo(() => {
    const mine = consultations.filter((t) =>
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

  const toggleSymptom = (sym) => setReq((p) => ({
    ...p, symptoms: p.symptoms.includes(sym) ? p.symptoms.filter((s) => s !== sym) : [...p.symptoms, sym]
  }));

  const switchMode = () => {
    if (mode === 'workbench') return setMode('farmer');
    if (!currentUser) return navigate('/profile');
    if (!currentUser.roles?.includes('consultant')) return setNotice('Access Denied: Register as a Consultant in your Profile first.');
    setMode('workbench');
  };

  const openCase = (c) => {
    setReq((p) => ({
      ...p, farmerName: p.farmerName || currentUser?.name || '', district, state,
      crop: p.crop || currentUser?.primaryCrops || '',
      acres: p.acres || currentUser?.landArea || currentUser?.landSize || '4.5',
      tier: tier?.name || p.tier
    }));
    setConsultant(c);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!consultant) return;
    recordConsultation({
      ...req,
      farmerName: req.farmerName.trim() || currentUser?.name || 'Kisan Grower',
      farmerId: currentUser?.id, district: req.district || district, state: req.state || state,
      category: filter.category !== ALL_CAT ? filter.category : tier?.specialty || '',
      urgency: filter.urgency, assignedConsultant: consultant.name, assignedConsultantId: consultant.id
    });
    setConsultant(null);
    setReq((p) => ({ ...p, symptoms: [], description: '' }));
    notify('Consultation ticket created and scientist assigned.', 'success');
  };

  return (
    <main className="consultation-page">
      {toast && (
        <div className="cs-toast-container">
          <div className={`cs-toast ${toast.type}`}>
            <span>{toast.message}</span>
            <button className="cs-toast-close" onClick={() => setToast(null)}>Close</button>
          </div>
        </div>
      )}

      <div className="consult-banner">
        <img src={heroImg} alt="Agricultural research field" className="consult-banner-img" />
        <div className="container consult-banner-container">
          <div className="consult-banner-text">
            <h1 className="consult-banner-title">
              {mode === 'workbench' ? 'Consultant Workbench & Case Queue' : 'Agronomy Consultation & Case Tracker'}
            </h1>
            <p className="consult-banner-sub">
              {mode === 'workbench'
                ? 'Inspect pre-filled district, crop stage, and symptom selections before issuing field prescriptions.'
                : 'Auto-synced with your profile district. Track every case from submission through 7-day follow-up.'}
            </p>
          </div>
        </div>
      </div>

      <div className="container consult-body">
        <div className="consult-mode-bar">
          <button className={mode === 'workbench' ? 'simple-secondary' : 'simple-primary'} onClick={switchMode}>
            {mode === 'workbench' ? 'Switch to Farmer View' : `Consultant Workbench (${pending.length})`}
          </button>
        </div>

        {mode === 'workbench' ? (
          <div className="consultant-queue">
            {[{ title: 'Active & Pending Cases', list: pending }, { title: 'Follow-Up & Resolved Archives', list: resolved }].map(({ title, list }) => (
              <section key={title} className="simple-panel">
                <div className="cq-panel-header"><h2>{title} ({list.length})</h2></div>
                <div className="cq-panel-content">
                  {list.length ? list.map((t) => (
                    <article key={t.id} className="cq-ticket-card">
                      <div className="cq-ticket-top">
                        <div>
                          <strong>{t.farmerName} — {t.crop} ({t.acres} Acres)</strong>
                          <div className="cq-ticket-submeta">
                            {t.district || 'Ludhiana'}, {t.state || 'Punjab'}
                            {t.growthStage && ` • Stage: ${t.growthStage}`}{t.tier && ` • ${t.tier}`}
                          </div>
                        </div>
                        <span className="cq-status">{t.status}</span>
                      </div>
                      {!!t.symptoms?.length && (
                        <div className="cs-symptom-chips">
                          {t.symptoms.map((s) => <span key={s} className="cs-symptom-chip">{s}</span>)}
                        </div>
                      )}
                      <p className="cq-ticket-desc">{t.description}</p>
                      {t.recommendation && <div className="cq-advisory-box"><strong>Advisory Issued:</strong> {t.recommendation}</div>}
                      {!DONE.includes(t.status) && (
                        <div className="cq-ticket-actions">
                          {['Pending Review', 'Submitted'].includes(t.status) && (
                            <>
                              <button className="simple-primary btn-sm" onClick={() => acceptConsultation(t.id, currentUser.name, currentUser.id)}>Assign to Me</button>
                              <button className="simple-secondary btn-sm" onClick={() => declineConsultation(t.id)}>Decline</button>
                            </>
                          )}
                          {replyId === t.id ? (
                            <div className="cq-reply-form">
                              <textarea className="form-control" rows={3} placeholder="Write agronomic prescription & 7-day check guidance..." value={reply} onChange={(e) => setReply(e.target.value)} />
                              <div className="cq-reply-actions">
                                <button className="simple-primary btn-sm" onClick={() => {
                                  respondToConsultation(t.id, reply, currentUser.id, currentUser.name);
                                  setReplyId(null); setReply('');
                                  notify('Advisory issued. Follow-up checkpoint scheduled.', 'success');
                                }}>Issue Advisory</button>
                                <button className="simple-secondary btn-sm" onClick={() => setReplyId(null)}>Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <button className="simple-primary btn-sm" onClick={() => { setReplyId(t.id); setReply(''); }}>Write Advisory Report</button>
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
            <section className="cs-tiers-section">
              <div className="cs-tiers-head">
                <h2>1. Choose an Agronomy Advisory Package</h2>
                <span>Selecting a tier automatically matches specialists below.</span>
              </div>
              <div className="cs-tiers-grid">
                {advisoryTiers.map((item) => (
                  <button key={item.id} type="button" className={`cs-tier-card ${tier?.id === item.id ? 'active' : ''}`} onClick={() => {
                    setTier(item); setField('tier', item.name);
                    setFilter((p) => ({ ...p, category: item.specialty || ALL_CAT }));
                  }}>
                    <div className="cs-tier-top">
                      <span className="cs-tier-price">{item.price}</span>
                      <span className="cs-tier-sla">{item.turnaround}</span>
                    </div>
                    <h3>{item.name}</h3><p>{item.description}</p>
                  </button>
                ))}
              </div>
            </section>

            <div className="consult-layout">
              <aside className="consult-filter">
                <h3 className="consult-filter-title">Diagnostic Filters</h3>
                <div className="consult-filter-fields">
                  {[['Specialty', 'category', problemCategories], ['Target Crop', 'crop', commodityCrops], ['Urgency', 'urgency', urgencyTiers]].map(([label, key, opts]) => (
                    <label key={key}>{label}
                      <select className="form-control" value={filter[key]} onChange={(e) => setFilter((p) => ({ ...p, [key]: e.target.value }))}>
                        {opts.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                {urgent && (
                  <div className="cs-sidebar-urgent-box">
                    <strong>Severe / Urgent Case?</strong>
                    <p>High-urgency pest or wilt alerts can be escalated immediately to Kisan Helpline.</p>
                    <a href="tel:18001801551" className="cs-helpline-btn full">Call 1800-180-1551</a>
                  </div>
                )}
              </aside>

              <div className="consult-results">
                <div className="consult-results-header"><h2>2. Select Verified Agronomist ({consultants.length})</h2></div>
                <div className="consultant-cards-list">
                  {consultants.map((c) => (
                    <article key={c.id} className="cc-card">
                      <img src={c.image} alt={c.name} className="cc-card-img" />
                      <div className="cc-card-body">
                        <div>
                          <strong className="cc-card-name">{c.name}</strong>
                          <p className="cc-card-role">{c.designation}</p>
                          <p className="cc-card-inst">{c.institutionBadge} • {c.district}, {c.state}</p>
                        </div>
                        <button className="cc-card-btn" onClick={() => openCase(c)}>Open Case with {c.name.split(' ')[1] || c.name}</button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {consultant && (
        <div className="simple-overlay" onClick={() => setConsultant(null)}>
          <section className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()}>
            <button className="dialog-close" onClick={() => setConsultant(null)}>Close</button>
            <h2>Open Case with {consultant.name}</h2>
            <div className="cs-dialog-autofill-note">Auto-filled context: <strong>{req.district}, {req.state}</strong></div>
            <form className="simple-form" onSubmit={onSubmit}>
              <div className="simple-grid">
                <label>Advisory Package
                  <select className="form-control" value={req.tier} onChange={(e) => setField('tier', e.target.value)}>
                    {advisoryTiers.map((t) => <option key={t.id} value={t.name}>{t.name} ({t.price})</option>)}
                  </select>
                </label>
                <label>Crop Growth Stage
                  <select className="form-control" value={req.growthStage} onChange={(e) => setField('growthStage', e.target.value)}>
                    {growthStages.map((st) => <option key={st}>{st}</option>)}
                  </select>
                </label>
              </div>
              <div className="simple-grid">
                <label>Your Name<input className="form-control" value={req.farmerName} onChange={(e) => setField('farmerName', e.target.value)} required /></label>
                <label>District<input className="form-control" value={req.district} onChange={(e) => setField('district', e.target.value)} required /></label>
              </div>
              <div className="simple-grid">
                <label>Crop<input className="form-control" value={req.crop} onChange={(e) => setField('crop', e.target.value)} required /></label>
                <label>Area (Acres)<input className="form-control" type="number" min="0.1" step="0.1" value={req.acres} onChange={(e) => setField('acres', e.target.value)} required /></label>
              </div>
              <div className="cs-dialog-symptoms">
                <span className="cs-sym-label">Visible Field Symptoms (Select all observed):</span>
                <div className="cs-sym-grid">
                  {symptomOptions.map((sym) => {
                    const checked = req.symptoms.includes(sym);
                    return <button key={sym} type="button" className={`cs-sym-pill ${checked ? 'selected' : ''}`} onClick={() => toggleSymptom(sym)}>{checked ? '[Selected] ' : ''}{sym}</button>;
                  })}
                </div>
              </div>
              <label>Additional Field Notes
                <textarea className="form-control" rows={3} value={req.description} onChange={(e) => setField('description', e.target.value)} placeholder="Describe irrigation timing, spray history, or residue status..." required />
              </label>
              {urgent && <div className="cs-dialog-urgent-strip">Urgent case detected — you can also call <strong>1800-180-1551</strong> right now.</div>}
              <button type="submit" className="simple-primary">Submit Structured Case</button>
            </form>
          </section>
        </div>
      )}

      {notice && (
        <div className="simple-overlay" onClick={() => setNotice(null)}>
          <div className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <button className="dialog-close" onClick={() => setNotice(null)}>Close</button>
            <h2 className="error-modal-title">Notice</h2>
            <p className="simple-muted">{notice}</p>
            <button className="simple-primary" style={{ marginTop: '16px', width: '100%' }} onClick={() => { setNotice(null); navigate('/profile'); }}>Go to Profile</button>
          </div>
        </div>
      )}
    </main>
  );
}