import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Consultation.css';
import consultationData from './consultationData.json';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useWeather } from '../hooks/useWeather';
import { DISTRICTS_DATA } from '../data/localitiesData';

const {
  heroImg,
  problemCategories,
  commodityCrops,
  urgencyTiers,
  advisoryTiers = [],
  growthStages = [],
  symptomOptions = [],
  defaultConsultants
} = consultationData;

const STATUS_STEPS = ['Submitted', 'Scientist Assigned', 'Advisory Issued', 'Follow-Up Due'];

function normalizeStepIndex(status) {
  if (status === 'Resolved') return 4;
  if (status === 'Follow-Up Due' || status === 'Report Ready' || status === 'Advisory Dispatched') return 3;
  if (status === 'Advisory Issued') return 2;
  if (status === 'Scientist Assigned' || status === 'Accepted' || status === 'Under Review') return 1;
  return 0;
}

export default function Consultation({ consultantView = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    consultations,
    recordConsultation,
    acceptConsultation,
    declineConsultation,
    respondToConsultation,
    recordConsultationOutcome,
    addConsultationReply
  } = useAuth();
  const { buyerLocation } = useMarketplace();

  // Active district context (auto-filled from Profile -> buyerLocation -> Ludhiana)
  const activeDistrictName = currentUser?.district || buyerLocation?.districtName || 'Ludhiana';
  const activeStateName = currentUser?.state || buyerLocation?.stateName || 'Punjab';
  const matchedDist =
    DISTRICTS_DATA.find((d) => d.name.toLowerCase() === activeDistrictName.toLowerCase()) ||
    DISTRICTS_DATA[0];
  const { data: weather } = useWeather(
    buyerLocation?.lat || matchedDist.lat,
    buyerLocation?.lon || matchedDist.lon
  );

  const [viewMode, setViewMode] = useState(consultantView ? 'workbench' : 'farmer');
  const [selectedTier, setSelectedTier] = useState(advisoryTiers[0] || null);
  const [filter, setFilter] = useState({
    category: problemCategories[0],
    crop: commodityCrops[0],
    urgency: urgencyTiers[0]
  });
  const [selected, setSelected] = useState(null);
  const [replyId, setReplyId] = useState(null);
  const [reply, setReply] = useState('');
  const [threadInputs, setThreadInputs] = useState({});
  const [outcomeNotes, setOutcomeNotes] = useState({});

  const [req, setReq] = useState(() => ({
    farmerName: currentUser?.name || '',
    district: activeDistrictName,
    state: activeStateName,
    crop: currentUser?.primaryCrops || '',
    acres: currentUser?.landArea || currentUser?.landSize || '4.5',
    tier: advisoryTiers[0]?.name || 'Quick Crop-Issue Triage',
    growthStage: growthStages[1] || 'Vegetative',
    symptoms: [],
    description: location.state?.prefillNote || ''
  }));

  const [errorMsg, setErrorMsg] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredConsultants = useMemo(() => {
    return defaultConsultants.filter((c) => {
      const matchCat =
        filter.category === problemCategories[0] ||
        (c.specialties || []).some((s) => s.toLowerCase().includes(filter.category.toLowerCase()));
      const matchCrop =
        filter.crop === commodityCrops[0] ||
        (c.cropsSpecialized || []).some((cr) =>
          cr.toLowerCase().includes(filter.crop.split('(')[0].trim().toLowerCase())
        );
      return matchCat && matchCrop;
    });
  }, [filter]);

  const resolvedStatuses = ['Advisory Dispatched', 'Report Ready', 'Follow-Up Due', 'Resolved', 'Declined'];
  const mine = consultations.filter(
    (t) =>
      t.assignedConsultantId === currentUser?.id ||
      t.assignedConsultant === currentUser?.name ||
      (!t.assignedConsultantId && ['Pending Review', 'Submitted', 'Scientist Assigned'].includes(t.status))
  );
  const pending = mine.filter((t) => !resolvedStatuses.includes(t.status));
  const resolved = mine.filter((t) => resolvedStatuses.includes(t.status));

  const farmerTickets = consultations.filter(
    (t) => !currentUser || t.farmerId === currentUser.id || t.farmerName === currentUser.name
  );

  const isUrgent =
    filter.urgency.toLowerCase().includes('high') || req.symptoms.length >= 2;

  const toggleSymptom = (symptom) => {
    setReq((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((s) => s !== symptom)
        : [...prev.symptoms, symptom]
    }));
  };

  const toggleWorkbench = () => {
    if (viewMode === 'farmer') {
      if (!currentUser) return navigate('/profile');
      if (!currentUser.roles?.includes('consultant')) {
        return setErrorMsg('Access Denied: Register as a Consultant in your Profile first.');
      }
      setViewMode('workbench');
    } else {
      setViewMode('farmer');
    }
  };

  const handleSelectTier = (tier) => {
    setSelectedTier(tier);
    setReq((prev) => ({ ...prev, tier: tier.name }));
    setFilter((prev) => ({ ...prev, category: tier.specialty || problemCategories[0] }));
  };

  const openBookDialog = (consultant) => {
    setReq((prev) => ({
      ...prev,
      farmerName: prev.farmerName || currentUser?.name || '',
      district: activeDistrictName,
      state: activeStateName,
      crop: prev.crop || currentUser?.primaryCrops || '',
      acres: prev.acres || currentUser?.landArea || currentUser?.landSize || '4.5',
      tier: selectedTier?.name || prev.tier
    }));
    setSelected(consultant);
  };

  const submitRequest = (e) => {
    e.preventDefault();
    const weatherSnap = weather
      ? `${weather.current.temperature}°C, ${weather.current.humidity}% RH, ${weather.current.label}`
      : 'Regional Telemetry';

    recordConsultation({
      farmerName: req.farmerName.trim() || currentUser?.name || 'Kisan Grower',
      farmerId: currentUser?.id,
      district: req.district || activeDistrictName,
      state: req.state || activeStateName,
      crop: req.crop,
      acres: req.acres,
      tier: req.tier,
      growthStage: req.growthStage,
      symptoms: req.symptoms,
      weatherContext: weatherSnap,
      description: req.description,
      category: filter.category !== problemCategories[0] ? filter.category : selectedTier?.specialty || '',
      urgency: filter.urgency,
      assignedConsultant: selected.name,
      assignedConsultantId: selected.id
    });
    setSelected(null);
    setReq((prev) => ({ ...prev, symptoms: [], description: '' }));
    showToast('Consultation ticket created and scientist assigned.', 'success');
  };

  const handleSendThreadReply = (ticketId) => {
    const msg = (threadInputs[ticketId] || '').trim();
    if (!msg) return;
    addConsultationReply(
      ticketId,
      currentUser?.name || 'Farmer',
      viewMode === 'workbench' ? 'Agronomist' : 'Farmer',
      msg
    );
    setThreadInputs((prev) => ({ ...prev, [ticketId]: '' }));
    showToast('Follow-up note added to case thread.', 'info');
  };

  const renderToast = () => {
    if (!toast) return null;
    return (
      <div className="cs-toast-container">
        <div className={`cs-toast ${toast.type}`}>
          <span>{toast.message}</span>
          <button className="cs-toast-close" onClick={() => setToast(null)}>Close</button>
        </div>
      </div>
    );
  };

  const renderBanner = () => (
    <div className="consult-banner">
      <img src={heroImg} alt="Agricultural research field" className="consult-banner-img" />
      <div className="consult-banner-overlay">
        <div className="container consult-banner-container">
          <div className="consult-banner-text">
            <span className="page-eyebrow">AGROGUIDE EXPERT ADVISORY</span>
            <h1 className="consult-banner-title">
              {viewMode === 'workbench' ? 'Consultant Workbench & Case Queue' : 'Agronomy Consultation & Case Tracker'}
            </h1>
            <p className="consult-banner-sub">
              {viewMode === 'workbench'
                ? 'Inspect pre-filled district micro-climate, crop stage, and symptom selections before issuing field prescriptions.'
                : 'Auto-synced with your farm district and live Open-Meteo weather. Track every case from submission through 7-day follow-up.'}
            </p>
            <div className="consult-banner-badges">
              <span className="cb-badge">Auto-Filled Farm Context</span>
              <span className="cb-badge">Structured Symptom Selector</span>
              <span className="cb-badge">7-Day Post-Treatment Verification</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContextStrip = () => (
    <section className="cs-context-strip" aria-label="Auto-filled farm and weather context">
      <div className="cs-context-items">
        <div>
          <span className="cs-ctx-label">ACTIVE DISTRICT</span>
          <strong>{activeDistrictName}, {activeStateName}</strong>
        </div>
        <div>
          <span className="cs-ctx-label">PARCEL &amp; CROPS</span>
          <strong>{req.acres || '4.5'} Acres • {req.crop || 'Wheat / Paddy'}</strong>
        </div>
        <div>
          <span className="cs-ctx-label">MICRO-CLIMATE SNAPSHOT</span>
          <strong>
            {weather
              ? `${weather.current.temperature}°C | ${weather.current.humidity}% RH | Wind ${weather.current.windSpeed} km/h`
              : 'Syncing Open-Meteo...'}
          </strong>
        </div>
      </div>
      <div className={`cs-helpline-bridge ${isUrgent ? 'urgent' : ''}`}>
        <div>
          <span className="cs-helpline-tag">
            {isUrgent ? 'URGENT ESCALATION RECOMMENDED' : 'KISAN KRISHI HELPLINE'}
          </span>
          <p>Severe pest outbreak or sudden wilt? Call toll-free immediately rather than waiting.</p>
        </div>
        <a href="tel:18001801551" className="cs-helpline-btn">
          Call 1800-180-1551
        </a>
      </div>
    </section>
  );

  const renderWorkbench = () => (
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
                      {t.growthStage ? ` • Stage: ${t.growthStage}` : ''}
                      {t.tier ? ` • ${t.tier}` : ''}
                    </div>
                  </div>
                  <span className="cq-status">{t.status}</span>
                </div>

                {t.symptoms && t.symptoms.length > 0 && (
                  <div className="cs-symptom-chips">
                    {t.symptoms.map((s) => <span key={s} className="cs-symptom-chip">{s}</span>)}
                  </div>
                )}

                {t.weatherContext && (
                  <p className="cq-weather-note">Weather at submission: {t.weatherContext}</p>
                )}

                <p className="cq-ticket-desc">{t.description}</p>
                {t.recommendation && (
                  <div className="cq-advisory-box"><strong>Advisory Issued:</strong> {t.recommendation}</div>
                )}

                {!resolvedStatuses.includes(t.status) && (
                  <div className="cq-ticket-actions">
                    {['Pending Review', 'Submitted'].includes(t.status) && (
                      <>
                        <button
                          className="simple-primary btn-sm"
                          onClick={() => acceptConsultation(t.id, currentUser.name, currentUser.id)}
                        >
                          Assign to Me
                        </button>
                        <button
                          className="simple-secondary btn-sm"
                          onClick={() => declineConsultation(t.id)}
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {replyId === t.id ? (
                      <div className="cq-reply-form">
                        <textarea
                          className="form-control"
                          rows={3}
                          placeholder="Write agronomic prescription & 7-day check guidance..."
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                        />
                        <div className="cq-reply-actions">
                          <button
                            className="simple-primary btn-sm"
                            onClick={() => {
                              respondToConsultation(t.id, reply, currentUser.id, currentUser.name);
                              setReplyId(null);
                              setReply('');
                              showToast('Advisory issued. Follow-up checkpoint scheduled.', 'success');
                            }}
                          >
                            Issue Advisory
                          </button>
                          <button className="simple-secondary btn-sm" onClick={() => setReplyId(null)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <button className="simple-primary btn-sm" onClick={() => setReplyId(t.id)}>
                        Write Advisory Report
                      </button>
                    )}
                  </div>
                )}
              </article>
            )) : <p className="simple-muted">No cases in this queue.</p>}
          </div>
        </section>
      ))}
    </div>
  );

  const renderFarmerMarketplace = () => (
    <>
      {renderContextStrip()}

      {/* Tiered Advisory Packages */}
      <section className="cs-tiers-section">
        <div className="cs-tiers-head">
          <h2>1. Choose an Agronomy Advisory Package</h2>
          <span>Selecting a tier automatically matches specialists below.</span>
        </div>
        <div className="cs-tiers-grid">
          {advisoryTiers.map((tier) => {
            const active = selectedTier?.id === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                className={`cs-tier-card ${active ? 'active' : ''}`}
                onClick={() => handleSelectTier(tier)}
              >
                <div className="cs-tier-top">
                  <span className="cs-tier-price">{tier.price}</span>
                  <span className="cs-tier-sla">{tier.turnaround}</span>
                </div>
                <h3>{tier.name}</h3>
                <p>{tier.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="consult-layout">
        <aside className="consult-filter">
          <h3 className="consult-filter-title">Diagnostic Filters</h3>
          <div className="consult-filter-fields">
            <label>Specialty
              <select className="form-control" value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
                {problemCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Target Crop
              <select className="form-control" value={filter.crop} onChange={(e) => setFilter({ ...filter, crop: e.target.value })}>
                {commodityCrops.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Urgency
              <select className="form-control" value={filter.urgency} onChange={(e) => setFilter({ ...filter, urgency: e.target.value })}>
                {urgencyTiers.map((u) => <option key={u}>{u}</option>)}
              </select>
            </label>
          </div>

          {isUrgent && (
            <div className="cs-sidebar-urgent-box">
              <strong>Severe / Urgent Case?</strong>
              <p>High-urgency pest or wilt alerts can be escalated immediately to Kisan Helpline.</p>
              <a href="tel:18001801551" className="cs-helpline-btn full">Call 1800-180-1551</a>
            </div>
          )}
        </aside>

        <div className="consult-results">
          <div className="consult-results-header">
            <h2>2. Select Verified Agronomist ({filteredConsultants.length})</h2>
          </div>
          <div className="consultant-cards-list">
            {filteredConsultants.map((c) => (
              <article key={c.id} className="cc-card">
                <img src={c.image} alt={c.name} className="cc-card-img" />
                <div className="cc-card-body">
                  <div>
                    <strong className="cc-card-name">{c.name}</strong>
                    <p className="cc-card-role">{c.designation}</p>
                    <p className="cc-card-inst">{c.institutionBadge} • {c.district}, {c.state}</p>
                  </div>
                  <button className="cc-card-btn" onClick={() => openBookDialog(c)}>
                    Open Case with {c.name.split(' ')[1] || c.name}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Case Thread & Follow-Up Checkpoints */}
      {farmerTickets.length > 0 && (
        <section className="cs-tracker-section">
          <h2>Case Threads &amp; 7-Day Follow-Up Checkpoints ({farmerTickets.length})</h2>
          <div className="cs-tracker-list">
            {farmerTickets.map((ticket) => {
              const stepIdx = normalizeStepIndex(ticket.status);
              const isDone = ticket.status === 'Resolved';
              return (
                <article key={ticket.id} className="cs-tracker-card">
                  <div className="cs-tracker-head">
                    <div>
                      <strong>{ticket.crop} ({ticket.acres} Acres) — {ticket.district || activeDistrictName}</strong>
                      <span className="cs-tracker-meta">
                        {ticket.id} • {ticket.tier || 'Advisory'} • {ticket.assignedConsultant || 'ICAR Desk'}
                        {ticket.growthStage ? ` • Stage: ${ticket.growthStage}` : ''}
                      </span>
                    </div>
                    <span className="cq-status">{isDone ? 'Resolved' : ticket.status}</span>
                  </div>

                  {/* 4-Step Pipeline */}
                  <div className="cs-stepper">
                    {STATUS_STEPS.map((label, idx) => (
                      <div key={label} className={`cs-step ${idx <= stepIdx ? 'done' : ''}`}>
                        <span className="cs-step-dot">{idx < stepIdx || isDone ? 'OK' : idx + 1}</span>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>

                  {ticket.symptoms && ticket.symptoms.length > 0 && (
                    <div className="cs-symptom-chips">
                      {ticket.symptoms.map((s) => <span key={s} className="cs-symptom-chip">{s}</span>)}
                    </div>
                  )}

                  {/* Case Thread */}
                  <div className="cs-thread-box">
                    {(ticket.thread && ticket.thread.length > 0
                      ? ticket.thread
                      : [
                          { sender: ticket.farmerName, role: 'Farmer', time: ticket.date, text: ticket.description },
                          ...(ticket.recommendation
                            ? [{ sender: ticket.assignedConsultant || 'Agronomist', role: 'Advisory', time: ticket.date, text: ticket.recommendation }]
                            : [])
                        ]
                    ).map((entry, idx) => (
                      <div key={idx} className="cs-thread-item">
                        <div className="cs-thread-meta">
                          <strong>{entry.sender}</strong> ({entry.role}) • <span>{entry.time}</span>
                        </div>
                        <p>{entry.text}</p>
                      </div>
                    ))}
                  </div>

                  {/* Follow-up reply */}
                  <div className="cs-thread-reply-row">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add field update or observation to case thread..."
                      value={threadInputs[ticket.id] || ''}
                      onChange={(e) => setThreadInputs({ ...threadInputs, [ticket.id]: e.target.value })}
                    />
                    <button type="button" className="simple-secondary btn-sm" onClick={() => handleSendThreadReply(ticket.id)}>
                      Post Update
                    </button>
                  </div>

                  {/* 7-Day Post-Treatment Outcome Check */}
                  {!isDone && (
                    <div className="cs-outcome-box">
                      <span className="cs-outcome-q">
                        Post-Treatment Checkpoint: Did the treatment resolve the issue after 7 days?
                      </span>
                      <div className="cs-outcome-actions">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Optional 7-day field note (e.g. leaf color recovered)..."
                          value={outcomeNotes[ticket.id] || ''}
                          onChange={(e) => setOutcomeNotes({ ...outcomeNotes, [ticket.id]: e.target.value })}
                        />
                        <button
                          type="button"
                          className="simple-primary btn-sm"
                          onClick={() => {
                            recordConsultationOutcome(ticket.id, true, outcomeNotes[ticket.id]);
                            showToast('Marked resolved and archived to your Profile Vault.', 'success');
                          }}
                        >
                          Yes, Resolved
                        </button>
                        <button
                          type="button"
                          className="simple-secondary btn-sm"
                          onClick={() => {
                            recordConsultationOutcome(ticket.id, false, outcomeNotes[ticket.id]);
                            showToast('Marked for scientist follow-up.', 'info');
                          }}
                        >
                          Needs Follow-Up
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </>
  );

  const renderRequestDialog = () => {
    if (!selected) return null;
    return (
      <div className="simple-overlay" onClick={() => setSelected(null)}>
        <section className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()}>
          <button className="dialog-close" onClick={() => setSelected(null)}>Close</button>
          <h2>Open Case with {selected.name}</h2>

          <div className="cs-dialog-autofill-note">
            Auto-filled context: <strong>{req.district}, {req.state}</strong>
            {weather ? ` • ${weather.current.temperature}°C, ${weather.current.humidity}% RH` : ''}
          </div>

          <form className="simple-form" onSubmit={submitRequest}>
            <div className="simple-grid">
              <label>
                Advisory Package
                <select className="form-control" value={req.tier} onChange={(e) => setReq({ ...req, tier: e.target.value })}>
                  {advisoryTiers.map((t) => (
                    <option key={t.id} value={t.name}>{t.name} ({t.price})</option>
                  ))}
                </select>
              </label>
              <label>
                Crop Growth Stage
                <select className="form-control" value={req.growthStage} onChange={(e) => setReq({ ...req, growthStage: e.target.value })}>
                  {growthStages.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </label>
            </div>

            <div className="simple-grid">
              <label>Your Name<input className="form-control" value={req.farmerName} onChange={(e) => setReq({ ...req, farmerName: e.target.value })} required /></label>
              <label>District<input className="form-control" value={req.district} onChange={(e) => setReq({ ...req, district: e.target.value })} required /></label>
            </div>

            <div className="simple-grid">
              <label>Crop<input className="form-control" value={req.crop} onChange={(e) => setReq({ ...req, crop: e.target.value })} required /></label>
              <label>Area (Acres)<input className="form-control" type="number" min="0.1" step="0.1" value={req.acres} onChange={(e) => setReq({ ...req, acres: e.target.value })} required /></label>
            </div>

            <div className="cs-dialog-symptoms">
              <span className="cs-sym-label">Visible Field Symptoms (Select all observed):</span>
              <div className="cs-sym-grid">
                {symptomOptions.map((sym) => {
                  const checked = req.symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      className={`cs-sym-pill ${checked ? 'selected' : ''}`}
                      onClick={() => toggleSymptom(sym)}
                    >
                      {checked ? '[Selected] ' : ''}{sym}
                    </button>
                  );
                })}
              </div>
            </div>

            <label>Additional Field Notes<textarea className="form-control" rows={3} value={req.description} onChange={(e) => setReq({ ...req, description: e.target.value })} placeholder="Describe irrigation timing, spray history, or residue status..." required /></label>

            {isUrgent && (
              <div className="cs-dialog-urgent-strip">
                Urgent case detected — you can also call <strong>1800-180-1551</strong> right now.
              </div>
            )}

            <button type="submit" className="simple-primary">Submit Structured Case</button>
          </form>
        </section>
      </div>
    );
  };

  const renderErrorDialog = () => {
    if (!errorMsg) return null;
    return (
      <div className="simple-overlay" onClick={() => setErrorMsg(null)}>
        <div className="request-dialog simple-panel" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
          <button className="dialog-close" onClick={() => setErrorMsg(null)}>Close</button>
          <h2 className="error-modal-title">Notice</h2>
          <p className="simple-muted">{errorMsg}</p>
          <button className="simple-primary" style={{ marginTop: '16px', width: '100%' }} onClick={() => { setErrorMsg(null); navigate('/profile'); }}>Go to Profile</button>
        </div>
      </div>
    );
  };

  return (
    <main className="consultation-page">
      {renderToast()}
      {renderBanner()}

      <div className="container consult-body">
        <div className="consult-mode-bar">
          <button className={viewMode === 'workbench' ? 'simple-secondary' : 'simple-primary'} onClick={toggleWorkbench}>
            {viewMode === 'workbench' ? 'Switch to Farmer View' : `Consultant Workbench (${pending.length})`}
          </button>
        </div>

        {viewMode === 'workbench' ? renderWorkbench() : renderFarmerMarketplace()}
      </div>

      {renderRequestDialog()}
      {renderErrorDialog()}
    </main>
  );
}
