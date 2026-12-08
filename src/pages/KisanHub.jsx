import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './KisanHub.css';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useToast } from '../context/ToastContext';
import { DISTRICTS_DATA } from '../data/localitiesData';
import { calculateResiduePlan, matchFieldTwins } from '../utils/fieldTwins';
import { RESIDUE_BUYERS, RESIDUE_OPTION_IMAGES } from '../data/farmServicesData';
import Modal from '../components/common/Modal';

export default function KisanHub() {
  const navigate = useNavigate();
  const { currentUser, addFarmNote, residueDeals, addResidueDeal, updateResidueDealStatus } = useAuth();
  const { buyerLocation } = useMarketplace();
  const { showToast } = useToast();

  // Sub-Navigation: 'overview' | 'buyers' | 'twins'
  const [activeTab, setActiveTab] = useState('overview');
  const [buyerViewRole, setBuyerViewRole] = useState('seller'); // 'seller' | 'buyer'
  const [buyerAuthError, setBuyerAuthError] = useState(null);
  const [districtName, setDistrictName] = useState(
    currentUser?.district || buyerLocation?.districtName || 'Ludhiana'
  );
  const [crop, setCrop] = useState('Paddy / Basmati');
  const [acres, setAcres] = useState(currentUser?.landArea || currentUser?.landSize || '45');
  const [harvestDate, setHarvestDate] = useState('2026-11-05');

  // Buyers & Offtake filter/sort/pool
  const [buyerTypeFilter, setBuyerTypeFilter] = useState('All');
  const [buyerSort, setBuyerSort] = useState('payout');
  const [poolWithTwin, setPoolWithTwin] = useState(false);
  const [detailBuyer, setDetailBuyer] = useState(null);

  // Direct Selling Modal state
  const [sellTarget, setSellTarget] = useState(null);
  const [sellForm, setSellForm] = useState({
    tonnes: '',
    pickupDate: '2026-11-08',
    pickupSession: 'Morning (06:00 - 11:00)',
    baleFormat: 'Baled (Moisture <= 18%)',
    transportBy: 'Buyer Arranged Pickup + Loader',
    contactPhone: currentUser?.emailOrPhone || '9876501234'
  });

  // Split-Lot / Multi-Session Planner state
  const [showSplitPlanner, setShowSplitPlanner] = useState(false);
  const [splitLot1Acres, setSplitLot1Acres] = useState('25');

  // Field Twin Opt-In state
  const [optInIds, setOptInIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('agri_field_twin_optins') || '[]');
    } catch {
      return [];
    }
  });
  const [peerConfirmedIds, setPeerConfirmedIds] = useState(['twin-pb-1']);

  const plan = useMemo(
    () => calculateResiduePlan({ crop, acres, harvestDate }),
    [crop, acres, harvestDate]
  );

  const effectiveTonnes = useMemo(() => {
    const base = plan.totalTonnes;
    return poolWithTwin ? Math.round((base + 18) * 10) / 10 : base;
  }, [plan.totalTonnes, poolWithTwin]);

  const buyersRanked = useMemo(() => {
    return RESIDUE_BUYERS.filter(
      (b) => buyerTypeFilter === 'All' || b.type === buyerTypeFilter
    )
      .map((b) => {
        const gross = Math.round(effectiveTonnes * b.ratePerTonne);
        const deduction = Math.round(effectiveTonnes * (b.deductionPerTonne || 0));
        const netPayout = Math.max(0, gross - deduction);
        const meetsMin = effectiveTonnes >= b.minTonnes;
        return { ...b, gross, deduction, netPayout, meetsMin };
      })
      .sort((a, b) =>
        buyerSort === 'nearest' ? a.distanceKm - b.distanceKm : b.netPayout - a.netPayout
      );
  }, [buyerTypeFilter, buyerSort, effectiveTonnes]);

  const splitSummary = useMemo(() => {
    const totalA = Math.max(1, Number(acres) || 45);
    const lot1 = Math.min(totalA, Math.max(0, Number(splitLot1Acres) || 0));
    const lot2 = Math.max(0, Math.round((totalA - lot1) * 10) / 10);
    const lot1Cost = Math.round(lot1 * 1550);
    const lot2BalerCost = Math.round(lot2 * 1420);
    const lot2Tonnes = Math.round(lot2 * (crop.includes('Paddy') ? 2.4 : 1.8) * 10) / 10;
    const lot2Payout = Math.round(lot2Tonnes * (1650 - 120));
    const combinedNet = lot2Payout - lot1Cost - lot2BalerCost;
    return { totalA, lot1, lot2, lot1Cost, lot2BalerCost, lot2Tonnes, lot2Payout, combinedNet };
  }, [acres, splitLot1Acres, crop]);

  const twins = useMemo(
    () =>
      matchFieldTwins({
        district: districtName,
        crop: currentUser?.primaryCrops || crop,
        acres
      }),
    [districtName, currentUser, crop, acres]
  );

  const handleSwitchBuyerIntake = () => {
    if (!currentUser) {
      navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub');
      return;
    }
    const roles = currentUser.roles || [currentUser.role];
    if (!roles.includes('residue_buyer') && !roles.includes('seller')) {
      setBuyerAuthError('Access Denied: Register as a Residue Buyer or Farm Seller in your Profile to manage incoming lots.');
      return;
    }
    setBuyerViewRole('buyer');
  };

  const openSellModal = (buyer) => {
    setSellTarget(buyer);
    setSellForm({
      tonnes: String(effectiveTonnes),
      pickupDate: '2026-11-08',
      pickupSession: 'Morning (06:00 - 11:00)',
      baleFormat: buyer.type.includes('Fodder') ? 'Dry Loose / Bundled Straw' : 'Baled (Moisture <= 18%)',
      transportBy: buyer.balerSupport || 'Buyer Arranged Pickup',
      contactPhone: currentUser?.emailOrPhone || '9876501234'
    });
  };

  const handleConfirmDeal = (e) => {
    e.preventDefault();
    if (!sellTarget) return;
    const qty = Math.max(1, Number(sellForm.tonnes) || effectiveTonnes);
    const estNet = Math.round(qty * (sellTarget.ratePerTonne - (sellTarget.deductionPerTonne || 0)));

    addResidueDeal({
      buyerName: sellTarget.name,
      buyerType: sellTarget.type,
      farmerName: currentUser?.name || 'Kisan Grower',
      crop,
      district: districtName,
      tonnes: qty,
      ratePerTonne: sellTarget.ratePerTonne,
      netPayout: estNet,
      pickupWindow: `${sellForm.pickupDate} • ${sellForm.pickupSession}`,
      baleFormat: sellForm.baleFormat,
      transportBy: sellForm.transportBy,
      contactPhone: sellForm.contactPhone,
      pooledWithTwin: poolWithTwin
    });

    setSellTarget(null);
    showToast(`Pickup request sent to ${sellTarget.name} for ${qty} Tonnes.`, 'success');
  };

  const handleBookServiceForOption = (category, implement, customAcres = acres) => {
    navigate('/services', {
      state: {
        category,
        implement,
        acres: String(customAcres),
        district: districtName,
        fromPlan: `${crop} (${customAcres} Acres)`
      }
    });
  };

  const handleSaveNote = () => {
    addFarmNote({
      title: `Stubble-to-Value Plan: ${crop} (${acres} Ac, ${districtName})`,
      detail: `${plan.totalTonnes}T residue estimated. Top buyer payout: ₹${(buyersRanked[0]?.netPayout || plan.netBalingValue).toLocaleString('en-IN')}. Happy Seeder window: ${plan.sowingWindow}.`
    });
    showToast('Residue plan saved to your Profile Advisory Vault.', 'success');
  };

  const handleAttachConsultation = () => {
    const prefillNote = `Stubble & Sowing Query (${districtName}, ${acres} Acres, ${crop}): Estimated ${plan.totalTonnes} tonnes residue. Seeking guidance on Happy Seeder timing vs Pusa Bio-Decomposer dosage.`;
    navigate('/consultation', { state: { prefillNote } });
  };

  const toggleOptIn = (peerId) => {
    setOptInIds((prev) => {
      const next = prev.includes(peerId) ? prev.filter((id) => id !== peerId) : [...prev, peerId];
      localStorage.setItem('agri_field_twin_optins', JSON.stringify(next));
      return next;
    });
    showToast('Updated Field Twin connection preference.', 'info');
  };

  return (
    <main className="kisanhub-page container">
      <header className="kh-hero">
        <span className="kh-eyebrow">REGENERATIVE FIELD HUB</span>
        <h1>Crop Residue Offtake, Direct Selling &amp; Field Twins</h1>
        <p>
          Estimate residue volume, compare CBG/pellet/fodder buyer payouts, request farm-gate pickup, or connect with nearby peer farmers.
        </p>

        <div className="kh-tabs" role="tablist" aria-label="Field Hub Views">
          <button
            type="button"
            className={`kh-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview &amp; Estimator
          </button>
          <button
            type="button"
            className={`kh-tab-btn ${activeTab === 'buyers' ? 'active' : ''}`}
            onClick={() => setActiveTab('buyers')}
          >
            Buyers &amp; Offtake ({RESIDUE_BUYERS.length})
          </button>
          <button
            type="button"
            className={`kh-tab-btn ${activeTab === 'twins' ? 'active' : ''}`}
            onClick={() => setActiveTab('twins')}
          >
            Field Twins ({twins.length})
          </button>
        </div>
      </header>

      {/* TAB 1: OVERVIEW & ESTIMATOR */}
      {activeTab === 'overview' && (
        <section className="kh-panel">
          <div className="kh-panel-head">
            <div>
              <h2>Stubble-to-Value Estimator &amp; Execution Plan</h2>
              <p>Enter parcel details to compute residue volume, split sessions, or launch machinery booking.</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setShowSplitPlanner((v) => !v)}
              >
                {showSplitPlanner ? 'Hide Split-Lot Planner' : 'Split-Lot Planner'}
              </button>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => setActiveTab('buyers')}
              >
                Compare {RESIDUE_BUYERS.length} Residue Buyers
              </button>
            </div>
          </div>

          <div className="kh-inputs-grid">
            <label>
              District
              <select value={districtName} onChange={(e) => setDistrictName(e.target.value)}>
                {DISTRICTS_DATA.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}, {d.stateName}</option>
                ))}
              </select>
            </label>

            <label>
              Harvested Crop
              <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="Paddy / Basmati">Paddy / Basmati Rice</option>
                <option value="Wheat">Wheat</option>
                <option value="Sugarcane">Sugarcane Trash</option>
              </select>
            </label>

            <label>
              Parcel Area (Acres)
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={acres}
                onChange={(e) => setAcres(e.target.value)}
              />
            </label>

            <label>
              Harvest Date
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
              />
            </label>
          </div>

          <div className="kh-summary-strip">
            <div>
              <span>ESTIMATED RESIDUE VOLUME</span>
              <strong>{plan.totalTonnes} Tonnes ({plan.area} Acres)</strong>
            </div>
            <div>
              <span>HAPPY SEEDER WINDOW</span>
              <strong>{plan.sowingWindow}</strong>
            </div>
            <div>
              <span>TOP BUYER NET PAYOUT</span>
              <strong>₹{(buyersRanked[0]?.netPayout || plan.netBalingValue).toLocaleString('en-IN')}</strong>
            </div>
          </div>

          {showSplitPlanner && (
            <div className="kh-split-box">
              <div className="kh-split-head">
                <h3>Split-Lot / Multi-Session Planner ({splitSummary.totalA} Acres Total)</h3>
                <span>Combine in-situ sowing + CBG baling across two session slots.</span>
              </div>
              <div className="kh-split-grid">
                <div className="kh-split-lot">
                  <label>
                    Lot 1 (Morning Slot • Happy Seeder Acres)
                    <input
                      type="number"
                      min="0"
                      max={splitSummary.totalA}
                      value={splitLot1Acres}
                      onChange={(e) => setSplitLot1Acres(e.target.value)}
                    />
                  </label>
                  <p>Est. Happy Seeder Service Cost: <strong>₹{splitSummary.lot1Cost.toLocaleString('en-IN')}</strong></p>
                </div>
                <div className="kh-split-lot">
                  <span className="kh-split-lot-title">Lot 2 (Afternoon Slot • Baled for CBG Buyer)</span>
                  <strong>{splitSummary.lot2} Acres ({splitSummary.lot2Tonnes} Tonnes)</strong>
                  <p>
                    Baler Cost: ₹{splitSummary.lot2BalerCost.toLocaleString('en-IN')} • CBG Payout: <strong>₹{splitSummary.lot2Payout.toLocaleString('en-IN')}</strong>
                  </p>
                </div>
              </div>
              <div className="kh-split-footer">
                <span>
                  Combined Net Outcome (Buyer Payout − Machinery Costs):{' '}
                  <strong>₹{splitSummary.combinedNet.toLocaleString('en-IN')}</strong>
                </span>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => handleBookServiceForOption('Land Prep & Ploughing', 'Happy Seeder', splitSummary.lot1 || acres)}
                >
                  Book Split-Lot Machinery &amp; Labour
                </button>
              </div>
            </div>
          )}

          <div className="kh-solutions-head">
            <h3>Actionable Stubble Execution Options &amp; Day-1 Checklists</h3>
          </div>
          <div className="kh-options-grid">
            <article className="kh-option-card">
              <div className="kh-option-media">
                <img src={RESIDUE_OPTION_IMAGES.seeder} alt="Tractor operating Happy Seeder" loading="lazy" />
                <span className="kh-media-tag">OPTION 1 • IN-SITU SOWING</span>
              </div>
              <div className="kh-option-body">
                <h3>Happy Seeder / Super Seeder</h3>
                <p>
                  Sow Rabi wheat directly into standing stubble within 1–7 days while moisture is ideal. Saves ₹{plan.seederSavings.toLocaleString('en-IN')} in tillage.
                </p>
                <div className="kh-checklist-box">
                  <strong>Day-1 Checklist:</strong>
                  <ul>
                    <li>Ensure combine harvester uses Super SMS spreader</li>
                    <li>Check soil moisture (14–18% ideal for zero-till)</li>
                    <li>Book 55+ HP tractor with Happy/Super Seeder</li>
                  </ul>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => handleBookServiceForOption('Land Prep & Ploughing', 'Happy Seeder')}
                >
                  Book Happy / Super Seeder
                </button>
              </div>
            </article>

            <article className="kh-option-card">
              <div className="kh-option-media">
                <img src={RESIDUE_OPTION_IMAGES.baling} alt="Baled crop residue in field" loading="lazy" />
                <span className="kh-media-tag">OPTION 2 • EX-SITU REVENUE</span>
              </div>
              <div className="kh-option-body">
                <h3>Baling &amp; Biomass / CBG Demand</h3>
                <p>
                  Bale ~{plan.balableTonnes} tonnes of dry straw for CBG or pellet buyers. Est. net value: ₹{plan.netBalingValue.toLocaleString('en-IN')}.
                </p>
                <div className="kh-checklist-box">
                  <strong>Day-1 Checklist:</strong>
                  <ul>
                    <li>Sun-dry cut stubble 48 hrs before raking/baling</li>
                    <li>Confirm buyer bale pickup window before sowing</li>
                    <li>Book Baler + Loader crew for farm-gate stacking</li>
                  </ul>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => handleBookServiceForOption('Harvesting & Residue Handling', 'Baler')}
                >
                  Book Baler + Loader Service
                </button>
              </div>
            </article>

            <article className="kh-option-card">
              <div className="kh-option-media">
                <img src={RESIDUE_OPTION_IMAGES.biodecomposer} alt="Bio-decomposer organic composting" loading="lazy" />
                <span className="kh-media-tag">OPTION 3 • BIO-COMPOSTING</span>
              </div>
              <div className="kh-option-body">
                <h3>Pusa Bio-Decomposer Spray</h3>
                <p>
                  Convert stubble into humus in ~{plan.compostDays} days (Ready: {plan.compostReadyDate}) without burning.
                </p>
                <div className="kh-checklist-box">
                  <strong>Day-1 Checklist:</strong>
                  <ul>
                    <li>Prepare 200 L/acre solution 4 days ahead</li>
                    <li>Apply light pre-spray irrigation if topsoil is dry</li>
                    <li>Follow with rotavator / shallow discing after spray</li>
                  </ul>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => handleBookServiceForOption('Farm Labour & Field Crews', 'Spraying')}
                >
                  Book Sprayer + Labour Crew
                </button>
              </div>
            </article>
          </div>

          <div className="kh-actions-row">
            <button type="button" className="btn-primary" onClick={handleSaveNote}>
              Save Plan to Profile Vault
            </button>
            <button type="button" className="btn-secondary" onClick={handleAttachConsultation}>
              Attach to Agronomy Consultation
            </button>
          </div>
        </section>
      )}

      {/* TAB 2: DEDICATED BUYERS & OFFTAKE WORKSPACE */}
      {activeTab === 'buyers' && (
        <section className="kh-panel">
          <div className="kh-buyers-toolbar">
            <div>
              <h2>Residue Buyers &amp; Offtake Workspace</h2>
              <p>
                Showing rates scaled to <strong>{effectiveTonnes} Tonnes</strong> ({crop}, {districtName}).
              </p>
            </div>

            <div className="kh-role-switch" role="group" aria-label="Buyers workspace perspective">
              <button
                type="button"
                className={buyerViewRole === 'seller' ? 'active' : ''}
                onClick={() => setBuyerViewRole('seller')}
              >
                Farmer / Seller View
              </button>
              <button
                type="button"
                className={buyerViewRole === 'buyer' ? 'active' : ''}
                onClick={handleSwitchBuyerIntake}
              >
                Buyer Intake Board ({residueDeals.length})
              </button>
            </div>
          </div>

          {buyerViewRole === 'seller' ? (
            <>
              <div className="kh-buyers-controls-bar">
                <select
                  aria-label="Filter buyer category"
                  value={buyerTypeFilter}
                  onChange={(e) => setBuyerTypeFilter(e.target.value)}
                >
                  <option value="All">All Buyer Types</option>
                  <option value="CBG / Bio-CNG">CBG / Bio-CNG Plants</option>
                  <option value="Pellet / Co-Firing">Biomass Pellet Units</option>
                  <option value="Dairy / Fodder">Dairy / Fodder</option>
                  <option value="CHC Baler Operator">CHC Baler Operators</option>
                </select>

                <select
                  aria-label="Sort residue buyers"
                  value={buyerSort}
                  onChange={(e) => setBuyerSort(e.target.value)}
                >
                  <option value="payout">Sort: Highest Payout</option>
                  <option value="nearest">Sort: Nearest Pickup</option>
                </select>

                <label className="kh-pool-toggle">
                  <input
                    type="checkbox"
                    checked={poolWithTwin}
                    onChange={(e) => setPoolWithTwin(e.target.checked)}
                  />
                  Pool +18T with Field Twin ({poolWithTwin ? `${effectiveTonnes}T Total` : `${plan.totalTonnes}T Base`})
                </label>
              </div>

              <div className="kh-buyers-grid">
                {buyersRanked.map((b) => (
                  <article key={b.id} className="kh-buyer-card">
                    <div className="kh-buyer-header">
                      <img src={b.imageUrl} alt={b.name} className="kh-buyer-thumb" loading="lazy" />
                      <div className="kh-buyer-head-info">
                        <div className="kh-buyer-badges">
                          <span className="kh-opt-tag">{b.type}</span>
                          {b.verified && <span className="kh-verified-pill">{b.facilityCode} • Verified</span>}
                        </div>
                        <h4>{b.name}</h4>
                        <span className="kh-dist-pill">{b.distanceKm} km away • {b.pickupMode}</span>
                      </div>
                    </div>

                    <p className="kh-buyer-cond">{b.condition}</p>

                    <div className="kh-buyer-metrics">
                      <div>
                        <span>Rate</span>
                        <strong>₹{b.ratePerTonne}/T (₹{(b.ratePerTonne / 1000).toFixed(2)}/kg)</strong>
                      </div>
                      <div>
                        <span>Min Threshold</span>
                        <strong>{b.minTonnes}T {b.meetsMin ? '(Met)' : '(Pool Needed)'}</strong>
                      </div>
                      <div>
                        <span>Est. Net Payout ({effectiveTonnes}T)</span>
                        <strong className="kh-payout-val">₹{b.netPayout.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    <div className="kh-buyer-actions">
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => openSellModal(b)}
                      >
                        Sell / Request Pickup
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setDetailBuyer(b)}
                      >
                        Buyer Rules &amp; Specs
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            /* Buyer-Side Intake Preview */
            <div className="kh-intake-board">
              <div className="kh-intake-banner">
                <strong>Buyer Intake Perspective:</strong> Inspect incoming farm residue lots, moisture specs, and pickup offer status.
              </div>
              {residueDeals.length > 0 ? (
                <div className="kh-deals-list">
                  {residueDeals.map((deal) => (
                    <div key={deal.id} className="kh-deal-row">
                      <div>
                        <strong>{deal.farmerName || 'Kisan Grower'} — {deal.tonnes} Tonnes ({deal.crop})</strong>
                        <span className="kh-deal-meta">
                          Target Buyer: {deal.buyerName} • Spec: {deal.baleFormat || 'Baled'} • Pickup: {deal.pickupWindow} • Net: ₹{deal.netPayout.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="kh-deal-actions">
                        <span className="kh-match-badge">{deal.status}</span>
                        <select
                          aria-label={`Buyer status for ${deal.id}`}
                          value={deal.status}
                          onChange={(e) => updateResidueDealStatus(deal.id, e.target.value)}
                        >
                          <option value="Open for Offers">Open for Offers</option>
                          <option value="Pickup Requested">Pickup Requested</option>
                          <option value="Slot Confirmed">Slot Confirmed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="kh-empty-intake">
                  <p>No active farm lots submitted yet. Switch to Farmer / Seller View and click Sell / Request Pickup to log an offer.</p>
                  <button type="button" className="btn-primary btn-sm" onClick={() => setBuyerViewRole('seller')}>
                    Back to Farmer / Seller View
                  </button>
                </div>
              )}
            </div>
          )}

          {residueDeals.length > 0 && buyerViewRole === 'seller' && (
            <div className="kh-deals-box" style={{ marginTop: '22px' }}>
              <h3>Active Residue Pickup Deals ({residueDeals.length})</h3>
              <div className="kh-deals-list">
                {residueDeals.map((deal) => (
                  <div key={deal.id} className="kh-deal-row">
                    <div>
                      <strong>{deal.buyerName}</strong> ({deal.tonnes} Tonnes • {deal.crop})
                      <span className="kh-deal-meta">
                        Est. Net ₹{deal.netPayout.toLocaleString('en-IN')} • {deal.pickupWindow} • {deal.transportBy}
                      </span>
                    </div>
                    <div className="kh-deal-actions">
                      <span className="kh-match-badge">{deal.status}</span>
                      <select
                        aria-label={`Deal status for ${deal.id}`}
                        value={deal.status}
                        onChange={(e) => updateResidueDealStatus(deal.id, e.target.value)}
                      >
                        <option value="Open for Offers">Open for Offers</option>
                        <option value="Pickup Requested">Pickup Requested</option>
                        <option value="Slot Confirmed">Slot Confirmed</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: FIELD TWINS */}
      {activeTab === 'twins' && (
        <section className="kh-panel">
          <div className="kh-panel-head">
            <div>
              <h2>Peer Farmer Field Twin Matching</h2>
              <p>
                Matched by district ({districtName}), crop cycle, and acreage ({acres} Acres). Private contact details stay hidden until both farmers opt in.
              </p>
            </div>
          </div>

          <div className="kh-twins-grid">
            {twins.map((peer) => {
              const userOptedIn = optInIds.includes(peer.id);
              const peerOptedIn = peerConfirmedIds.includes(peer.id);
              const mutualMatch = userOptedIn && peerOptedIn;

              return (
                <article key={peer.id} className="kh-twin-card">
                  <div className="kh-twin-top">
                    <div>
                      <span className="kh-opt-tag">{peer.block} • {peer.district}</span>
                      <h3>{peer.alias}</h3>
                    </div>
                    <span className="kh-match-badge">{peer.matchScore}% Twin Match</span>
                  </div>

                  <div className="kh-twin-meta">
                    <span><strong>Crop:</strong> {peer.crop}</span>
                    <span><strong>Parcel:</strong> {peer.acres} Acres</span>
                    <span><strong>Soil:</strong> {peer.soil}</span>
                  </div>

                  <p className="kh-twin-note">Field Note: {peer.note}</p>

                  <div className="kh-twin-privacy">
                    {mutualMatch ? (
                      <div className="kh-contact-revealed">
                        <strong>Mutual Opt-In Active:</strong> {peer.contact}
                      </div>
                    ) : (
                      <div className="kh-contact-locked">
                        {userOptedIn
                          ? 'You opted in — awaiting peer confirmation to unlock contact.'
                          : 'Private contact hidden until both growers opt in.'}
                      </div>
                    )}
                  </div>

                  <div className="kh-twin-actions">
                    <button
                      type="button"
                      className={userOptedIn ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                      onClick={() => toggleOptIn(peer.id)}
                    >
                      {userOptedIn ? 'Withdraw Opt-In' : 'Opt-In to Share Contact / Pool'}
                    </button>
                    {!peerOptedIn && userOptedIn && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => {
                          setPeerConfirmedIds((prev) => [...prev, peer.id]);
                          showToast(`${peer.alias} accepted mutual opt-in!`, 'success');
                        }}
                      >
                        Simulate Peer Accept
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Buyer Detail Modal */}
      <Modal
        isOpen={Boolean(detailBuyer)}
        onClose={() => setDetailBuyer(null)}
        title={detailBuyer ? detailBuyer.name : 'Buyer Rules'}
        maxWidth="540px"
      >
        {detailBuyer && (
          <div className="kh-detail-modal">
            <img src={detailBuyer.imageUrl} alt={detailBuyer.name} className="kh-detail-img" />
            <div className="kh-sell-summary">
              <span>Facility Code: <strong>{detailBuyer.facilityCode}</strong></span>
              <span>Category: <strong>{detailBuyer.type}</strong></span>
              <span>Logistics: <strong>{detailBuyer.pickupMode} ({detailBuyer.distanceKm} km away)</strong></span>
              <span>Rate: <strong>₹{detailBuyer.ratePerTonne}/Tonne</strong> (Deduction: ₹{detailBuyer.deductionPerTonne}/T)</span>
              <span>Minimum Lot: <strong>{detailBuyer.minTonnes} Tonnes</strong></span>
              <span>Baler Support: <strong>{detailBuyer.balerSupport}</strong></span>
            </div>
            <p className="kh-buyer-cond" style={{ marginBottom: '16px' }}>
              Quality Condition: {detailBuyer.condition}
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const target = detailBuyer;
                setDetailBuyer(null);
                openSellModal(target);
              }}
            >
              Proceed to Sell / Request Pickup
            </button>
          </div>
        )}
      </Modal>

      {/* Direct Sell / Pickup Commitment Modal */}
      <Modal
        isOpen={Boolean(sellTarget)}
        onClose={() => setSellTarget(null)}
        title={sellTarget ? `Sell Residue to ${sellTarget.name}` : 'Sell Residue'}
        maxWidth="560px"
      >
        {sellTarget && (
          <form onSubmit={handleConfirmDeal} className="kh-sell-form">
            <div className="kh-sell-summary">
              <span>Buyer Rate: <strong>₹{sellTarget.ratePerTonne}/Tonne</strong></span>
              <span>Deduction (Baling/Handling): <strong>₹{sellTarget.deductionPerTonne}/Tonne</strong></span>
              <span>
                Est. Net Payout:{' '}
                <strong>
                  ₹{Math.round((Number(sellForm.tonnes) || 0) * (sellTarget.ratePerTonne - sellTarget.deductionPerTonne)).toLocaleString('en-IN')}
                </strong>
              </span>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label" htmlFor="sell-tonnes">Committed Tonnage (Tonnes)</label>
                <input
                  id="sell-tonnes"
                  type="number"
                  min="1"
                  step="0.5"
                  className="form-control"
                  value={sellForm.tonnes}
                  onChange={(e) => setSellForm({ ...sellForm, tonnes: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sell-date">Preferred Pickup Date</label>
                <input
                  id="sell-date"
                  type="date"
                  className="form-control"
                  value={sellForm.pickupDate}
                  onChange={(e) => setSellForm({ ...sellForm, pickupDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label" htmlFor="sell-session">Pickup Session</label>
                <select
                  id="sell-session"
                  className="form-control"
                  value={sellForm.pickupSession}
                  onChange={(e) => setSellForm({ ...sellForm, pickupSession: e.target.value })}
                >
                  <option value="Morning (06:00 - 11:00)">Morning (06:00 - 11:00)</option>
                  <option value="Afternoon (12:00 - 17:00)">Afternoon (12:00 - 17:00)</option>
                  <option value="Evening (18:00 - 22:00)">Evening (18:00 - 22:00)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sell-format">Moisture / Bale Format</label>
                <select
                  id="sell-format"
                  className="form-control"
                  value={sellForm.baleFormat}
                  onChange={(e) => setSellForm({ ...sellForm, baleFormat: e.target.value })}
                >
                  <option value="Baled (Moisture <= 18%)">Baled (Moisture &lt;= 18%)</option>
                  <option value="Dry Loose / Bundled Straw">Dry Loose / Bundled Straw</option>
                  <option value="Chopped Dry Straw">Chopped Dry Straw</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label" htmlFor="sell-transport">Baler / Transport Responsibility</label>
                <select
                  id="sell-transport"
                  className="form-control"
                  value={sellForm.transportBy}
                  onChange={(e) => setSellForm({ ...sellForm, transportBy: e.target.value })}
                >
                  <option value="Buyer Arranged Pickup + Loader">Buyer Arranged Pickup + Loader</option>
                  <option value="CHC Baler + Rake + Buyer Truck">CHC Baler + Rake + Buyer Truck</option>
                  <option value="Farmer Trolley Self-Delivery">Farmer Trolley Self-Delivery</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sell-phone">Contact Confirmation *</label>
                <input
                  id="sell-phone"
                  type="text"
                  className="form-control"
                  value={sellForm.contactPhone}
                  onChange={(e) => setSellForm({ ...sellForm, contactPhone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="kh-actions-row">
              <button type="submit" className="btn-primary">Submit Pickup Request</button>
              <button type="button" className="btn-secondary" onClick={() => setSellTarget(null)}>Cancel</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(buyerAuthError)}
        onClose={() => setBuyerAuthError(null)}
        title="Authorized Buyer / Seller Access Required"
        maxWidth="460px"
      >
        <p style={{ color: '#475569', marginBottom: '18px' }}>{buyerAuthError}</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setBuyerAuthError(null);
              navigate('/profile?role=residue_buyer&redirect=%2Fkisan-hub');
            }}
          >
            Go to Profile
          </button>
          <button type="button" className="btn-secondary" onClick={() => setBuyerAuthError(null)}>
            Close
          </button>
        </div>
      </Modal>
    </main>
  );
}
