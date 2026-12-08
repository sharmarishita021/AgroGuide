import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Profile.css';
import profileData from './profileData.json';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMarketplace } from '../context/MarketplaceContext';

const { heroBg } = profileData;

const ROLE_LOGIN_HINTS = [
  { key: 'kisan', label: 'Kisan', contact: '9876501234', pass: 'password123' },
  { key: 'seller', label: 'Seller', contact: '9876543210', pass: 'password123' },
  { key: 'consultant', label: 'Consultant', contact: 'r.verma@pau.edu', pass: 'password123' },
  { key: 'service_provider', label: 'Service Provider', contact: '9876540000', pass: 'password123' },
  { key: 'residue_buyer', label: 'Residue Buyer', contact: '9876549999', pass: 'password123' }
];

function RoleBadge({ role }) {
  return <span className="pf-role-badge">{role.replace('_', ' ')}</span>;
}

function ConsultTicketCard({ ticket, viewAs }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="pf-ticket-card">
      <div className="pf-ticket-card-head">
        <span className="pf-ticket-card-crop">
          {ticket.crop} {ticket.tier ? `• ${ticket.tier}` : ''}
        </span>
        <div className="pf-ticket-card-actions">
          <span className="pf-ticket-status-pill">{ticket.status}</span>
          <button className="pf-expand-arrow-btn" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Less' : 'More'}
          </button>
        </div>
      </div>
      <div className="pf-ticket-card-meta">
        {viewAs === 'client' && ticket.assignedConsultant && (
          <span>Consultant: <strong>{ticket.assignedConsultant}</strong></span>
        )}
        {viewAs === 'consultant' && (
          <span>Farmer: <strong>{ticket.farmerName}</strong></span>
        )}
        {ticket.district && <span>{ticket.district}</span>}
        {ticket.growthStage && <span>Stage: {ticket.growthStage}</span>}
      </div>
      {expanded ? (
        <div className="pf-ticket-expanded">
          <p className="pf-ticket-card-desc"><strong>Details:</strong> {ticket.description}</p>
          {ticket.recommendation && (
            <div className="pf-ticket-advisory"><strong>Advisory:</strong> {ticket.recommendation}</div>
          )}
          {ticket.outcomeNote && (
            <p className="pf-ticket-card-desc"><strong>7-Day Outcome:</strong> {ticket.outcomeNote}</p>
          )}
        </div>
      ) : (
        <p className="pf-ticket-card-desc pf-ticket-card-desc--truncated">{ticket.description}</p>
      )}
    </div>
  );
}

function AddRoleModal({ roleType, onClose, onAdd }) {
  const initialByRole = {
    kisan: { landArea: '4.5', primaryCrops: 'Wheat & Paddy', irrigationSource: 'Solar Tubewell & Canal' },
    seller: { businessName: '', category: 'Grains & Cereals', pickupAddress: '', licenseGstId: '', organicCertified: true },
    consultant: { designation: '', institution: '', icarExtensionId: '', qualifications: '', experience: '', specializations: '', bio: '' },
    service_provider: { hubName: '', fleetCategory: 'Tractors', chcLicenseId: '', serviceDistrict: 'Ludhiana' },
    residue_buyer: { facilityName: '', buyerCategory: 'CBG / Bio-CNG', facilityCode: '', serviceDistrict: 'Ludhiana' }
  };

  const [form, setForm] = useState(initialByRole[roleType] || {});
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const titleByRole = {
    kisan: 'Register Farmland (Kisan)',
    seller: 'Register as Farm Seller',
    consultant: 'Register as Consultant / Expert',
    service_provider: 'Register as Service Provider (CHC / Tractor Fleet)',
    residue_buyer: 'Register as Residue Offtake Buyer (CBG / Pellet)'
  };

  return (
    <div className="simple-overlay" onClick={onClose}>
      <div className="edit-modal simple-panel" onClick={(e) => e.stopPropagation()}>
        <div className="edit-modal-head">
          <h2>{titleByRole[roleType] || 'Register Role'}</h2>
          <button className="dialog-close" onClick={onClose}>Close</button>
        </div>
        <form
          className="simple-form"
          onSubmit={(e) => {
            e.preventDefault();
            onAdd(roleType, form);
            onClose();
          }}
        >
          {roleType === 'kisan' && (
            <>
              <label>Land Area (Acres) *<input className="form-control" type="number" step="0.1" min="0.1" value={form.landArea || ''} onChange={(e) => update('landArea', e.target.value)} required /></label>
              <label>Primary Crops *<input className="form-control" value={form.primaryCrops || ''} onChange={(e) => update('primaryCrops', e.target.value)} required /></label>
              <label>Irrigation Source<input className="form-control" value={form.irrigationSource || ''} onChange={(e) => update('irrigationSource', e.target.value)} /></label>
            </>
          )}
          {roleType === 'seller' && (
            <>
              <label>Store / Farm Name *<input className="form-control" value={form.businessName || ''} onChange={(e) => update('businessName', e.target.value)} required /></label>
              <label>Category *
                <select className="form-control" value={form.category || 'Grains & Cereals'} onChange={(e) => update('category', e.target.value)}>
                  <option>Grains &amp; Cereals</option>
                  <option>Fruits &amp; Vegetables</option>
                  <option>Seeds</option>
                  <option>Fertilizers</option>
                  <option>Equipment</option>
                </select>
              </label>
              <label>Pickup Address *<input className="form-control" value={form.pickupAddress || ''} onChange={(e) => update('pickupAddress', e.target.value)} required /></label>
              <label>License / GST / FPO ID *<input className="form-control" value={form.licenseGstId || ''} onChange={(e) => update('licenseGstId', e.target.value)} required /></label>
            </>
          )}

          {roleType === 'consultant' && (
            <>
              <div className="simple-grid">
                <label>Designation *<input className="form-control" value={form.designation || ''} onChange={(e) => update('designation', e.target.value)} placeholder="e.g. Agronomist" required /></label>
                <label>Qualification *<input className="form-control" value={form.qualifications || ''} onChange={(e) => update('qualifications', e.target.value)} placeholder="e.g. Ph.D." required /></label>
              </div>
              <div className="simple-grid">
                <label>Institution *<input className="form-control" value={form.institution || ''} onChange={(e) => update('institution', e.target.value)} placeholder="e.g. PAU Ludhiana" required /></label>
                <label>Experience (Years) *<input className="form-control" type="number" min="0" value={form.experience || ''} onChange={(e) => update('experience', e.target.value)} required /></label>
              </div>
              <label>ICAR / Reg ID *<input className="form-control" value={form.icarExtensionId || ''} onChange={(e) => update('icarExtensionId', e.target.value)} required /></label>
              <label>Specialties *<input className="form-control" value={form.specializations || ''} onChange={(e) => update('specializations', e.target.value)} placeholder="Soil Health, Pest Control" required /></label>
              <label>Bio *<textarea className="form-control" rows={3} value={form.bio || ''} onChange={(e) => update('bio', e.target.value)} required /></label>
            </>
          )}

          {roleType === 'service_provider' && (
            <>
              <label>CHC Hub / Tractor Owner / Crew Name *<input className="form-control" value={form.hubName || ''} onChange={(e) => update('hubName', e.target.value)} placeholder="e.g. Samrala Tractor & Seeder CHC" required /></label>
              <label>Primary Fleet Category *
                <select className="form-control" value={form.fleetCategory || 'Tractors'} onChange={(e) => update('fleetCategory', e.target.value)}>
                  <option>Tractors</option>
                  <option>Land Prep &amp; Ploughing</option>
                  <option>Harvesting &amp; Residue Handling</option>
                  <option>Farm Labour &amp; Field Crews</option>
                </select>
              </label>
              <label>CHC / Registration ID *<input className="form-control" value={form.chcLicenseId || ''} onChange={(e) => update('chcLicenseId', e.target.value)} placeholder="e.g. PB-CHC-LDH-2026" required /></label>
              <label>Base District *<input className="form-control" value={form.serviceDistrict || ''} onChange={(e) => update('serviceDistrict', e.target.value)} required /></label>
            </>
          )}

          {roleType === 'residue_buyer' && (
            <>
              <label>Plant / Buyer Organization Name *<input className="form-control" value={form.facilityName || ''} onChange={(e) => update('facilityName', e.target.value)} placeholder="e.g. Samrala Bio-CNG Plant" required /></label>
              <label>Offtake Category *
                <select className="form-control" value={form.buyerCategory || 'CBG / Bio-CNG'} onChange={(e) => update('buyerCategory', e.target.value)}>
                  <option>CBG / Bio-CNG</option>
                  <option>Pellet / Co-Firing</option>
                  <option>Dairy / Fodder</option>
                  <option>CHC Baler Operator</option>
                </select>
              </label>
              <label>Facility Code / Reg ID *<input className="form-control" value={form.facilityCode || ''} onChange={(e) => update('facilityCode', e.target.value)} placeholder="e.g. CBG-PB-01" required /></label>
              <label>Pickup District *<input className="form-control" value={form.serviceDistrict || ''} onChange={(e) => update('serviceDistrict', e.target.value)} required /></label>
            </>
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button type="submit" className="simple-primary">Submit Role</button>
            <button type="button" className="simple-secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FarmParcelSection({ user, onUpdate, showToast }) {
  const defaultPlots = user.plots && user.plots.length > 0
    ? user.plots
    : [
        {
          id: 'plot-main',
          name: 'Plot A — Main Parcel',
          district: `${user.district || 'Ludhiana'}, ${user.state || 'Punjab'}`,
          acreage: user.landArea || user.landSize || '4.5',
          irrigation: user.irrigationSource || 'Solar Tubewell & Canal',
          crops: user.primaryCrops || 'Wheat (PBW-826) & Paddy',
          soilNotes: user.soilType || 'Alluvial Sandy Loam (pH 7.4) • Split N + Zinc'
        },
        {
          id: 'plot-east',
          name: 'Plot B — Tubewell Block',
          district: `${user.district || 'Ludhiana'}, ${user.state || 'Punjab'}`,
          acreage: '2.0',
          irrigation: 'Subsurface Drip + Tubewell',
          crops: 'Mustard (Giriraj) & Moong Dal',
          soilNotes: 'Light Sandy Loam • Composted with Paddy Residue'
        }
      ];

  const [plots, setPlots] = useState(defaultPlots);
  const [activePlotId, setActivePlotId] = useState(defaultPlots[0].id);
  const [addingPlot, setAddingPlot] = useState(false);
  const [newPlot, setNewPlot] = useState({ name: '', acreage: '', irrigation: '', crops: '', soilNotes: '' });

  const activePlot = plots.find((p) => p.id === activePlotId) || plots[0];

  const handleAddPlot = (e) => {
    e.preventDefault();
    if (!newPlot.name.trim() || Number(newPlot.acreage) <= 0) {
      showToast('Provide a valid plot name and acreage.', 'warning');
      return;
    }
    const created = {
      id: 'plot-' + Date.now(),
      name: newPlot.name.trim(),
      district: `${user.district || 'Ludhiana'}, ${user.state || 'Punjab'}`,
      acreage: newPlot.acreage,
      irrigation: newPlot.irrigation || 'Canal & Tubewell',
      crops: newPlot.crops || 'Seasonal Crops',
      soilNotes: newPlot.soilNotes || 'Standard NPK schedule'
    };
    const updated = [...plots, created];
    setPlots(updated);
    setActivePlotId(created.id);
    onUpdate({ plots: updated });
    setNewPlot({ name: '', acreage: '', irrigation: '', crops: '', soilNotes: '' });
    setAddingPlot(false);
    showToast(`Added "${created.name}" to your land parcels.`, 'success');
  };

  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <h3>Land Parcels</h3>
        <button type="button" className="simple-secondary btn-sm" onClick={() => setAddingPlot(!addingPlot)}>
          {addingPlot ? 'Cancel' : '+ Add Plot'}
        </button>
      </div>

      <div className="pf-plot-switcher">
        {plots.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`pf-plot-pill ${activePlot.id === p.id ? 'active' : ''}`}
            onClick={() => setActivePlotId(p.id)}
          >
            {p.name} ({p.acreage} Ac)
          </button>
        ))}
      </div>

      {addingPlot && (
        <form className="simple-form pf-new-plot-form" onSubmit={handleAddPlot}>
          <div className="simple-grid">
            <label>Plot Name *<input className="form-control" value={newPlot.name} onChange={(e) => setNewPlot({ ...newPlot, name: e.target.value })} placeholder="Plot C" required /></label>
            <label>Acreage *<input className="form-control" type="number" step="0.1" min="0.1" value={newPlot.acreage} onChange={(e) => setNewPlot({ ...newPlot, acreage: e.target.value })} required /></label>
          </div>
          <div className="simple-grid">
            <label>Irrigation<input className="form-control" value={newPlot.irrigation} onChange={(e) => setNewPlot({ ...newPlot, irrigation: e.target.value })} placeholder="Solar Pump" /></label>
            <label>Crops<input className="form-control" value={newPlot.crops} onChange={(e) => setNewPlot({ ...newPlot, crops: e.target.value })} placeholder="Wheat, Paddy" /></label>
          </div>
          <button type="submit" className="simple-primary btn-sm">Save Plot</button>
        </form>
      )}

      <dl className="pf-details-grid">
        <div><dt>Zone</dt><dd>{activePlot.district}</dd></div>
        <div><dt>Area &amp; Irrigation</dt><dd>{activePlot.acreage} Ac • {activePlot.irrigation}</dd></div>
        <div><dt>Crops</dt><dd>{activePlot.crops}</dd></div>
      </dl>
    </div>
  );
}

function SellerSection({ user, orders, onUpdateOrderStatus, products, onUpdateListingStatus, showToast }) {
  const myOrders = orders.filter((o) => o.farmerName === user.name || o.sellerId === user.id);
  const myListings = products.filter((p) => p.farmerName === user.name);
  const displayListings = myListings.length > 0 ? myListings : products.slice(0, 3);
  const activeCount = displayListings.filter((i) => (i.listingStatus || 'Available') === 'Available').length;
  const soldCount = displayListings.filter((i) => i.listingStatus === 'Sold Out').length;
  const isOrganic = Boolean(user.certification || user.organicCertified);

  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Seller Trust &amp; Fulfillment Snapshot</h3>
          <div className="pf-verify-strip">
            <span className="pf-verify-pill verified">Verified Farm Seller</span>
            {isOrganic && <span className="pf-verify-pill organic">Organic Certified</span>}
          </div>
        </div>
        <Link to="/marketplace" className="simple-secondary btn-sm">
          Open Marketplace
        </Link>
      </div>

      <div className="pf-trust-grid">
        <div className="pf-trust-stat">
          <span>Active Listings</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="pf-trust-stat">
          <span>Sold / Completed</span>
          <strong>{soldCount}</strong>
        </div>
        <div className="pf-trust-stat">
          <span>Fulfillment Reliability</span>
          <strong>96% On-Time</strong>
        </div>
        <div className="pf-trust-stat">
          <span>Avg Response</span>
          <strong>&lt; 2 Hours</strong>
        </div>
      </div>

      <p className="pf-sub-label">Marketplace Listing Status ({displayListings.length})</p>
      {displayListings.map((item) => (
        <div key={item.id} className="pf-list-row">
          <div>
            <strong>{item.title}</strong>
            <span className="simple-muted">₹{item.price}/{item.unit} • {item.district}</span>
          </div>
          <select
            aria-label={`Listing status for ${item.title}`}
            className="pf-status-select"
            value={item.listingStatus || 'Available'}
            onChange={(e) => {
              onUpdateListingStatus(item.id, e.target.value);
              showToast(`Updated "${item.title}" to ${e.target.value}`, 'success');
            }}
          >
            <option value="Available">Available</option>
            <option value="Reserved">Reserved</option>
            <option value="Sold Out">Sold Out</option>
          </select>
        </div>
      ))}

      <p className="pf-sub-label">Buyer Inquiry &amp; Order Pipeline ({myOrders.length})</p>
      {myOrders.length > 0 ? (
        myOrders.map((o) => (
          <div key={o.id} className="pf-list-row">
            <div>
              <strong>{o.productTitle}</strong>
              <span className="simple-muted">
                Buyer: {o.buyerName} • {o.quantity} {o.unit} (₹{(o.totalAmount || 0).toLocaleString('en-IN')})
              </span>
            </div>
            <select
              aria-label={`Order status for ${o.id}`}
              className="pf-status-select"
              value={o.status}
              onChange={(e) => {
                onUpdateOrderStatus(o.id, e.target.value);
                showToast(`Order ${o.id} marked "${e.target.value}"`, 'success');
              }}
            >
              <option value="Placed">Placed</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Dispatched to Mandi Hub">Dispatched to Mandi Hub</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>
        ))
      ) : (
        <p className="simple-muted">No incoming buyer inquiries yet.</p>
      )}
    </div>
  );
}

function ServiceProviderSection({ user, customServiceProviders, serviceBookings }) {
  const myFleet = customServiceProviders.filter(
    (p) => !p.ownerName || p.ownerName === user.name
  );
  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Service Provider Fleet</h3>
          <span className="pf-verify-pill verified">Authorized Provider</span>
        </div>
        <Link to="/services/provider" className="simple-primary btn-sm">
          Manage Fleet
        </Link>
      </div>

      <dl className="pf-details-grid">
        <div><dt>Hub</dt><dd>{user.hubName || user.name}</dd></div>
        <div><dt>Category</dt><dd>{user.fleetCategory || 'Tractors & Implements'}</dd></div>
        <div><dt>Reg ID</dt><dd>{user.chcLicenseId || 'CHC-2026'}</dd></div>
      </dl>

      {myFleet.length > 0 && (
        <>
          <p className="pf-sub-label">Listed Fleet ({myFleet.length})</p>
          {myFleet.map((p) => (
            <div key={p.id} className="pf-list-row">
              <strong>{p.name}</strong>
              <span className="simple-muted">₹{p.baseRatePerAcre}/Ac • {p.supportsSelfDrive ? 'Self-Drive' : 'With Driver'}</span>
            </div>
          ))}
        </>
      )}

      {serviceBookings.length > 0 && (
        <>
          <p className="pf-sub-label">Bookings ({serviceBookings.length})</p>
          {serviceBookings.slice(0, 3).map((b) => (
            <div key={b.id} className="pf-list-row">
              <strong>{b.providerName}</strong>
              <span className="pf-status-tag">{b.date} • {b.status}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function ResidueBuyerSection({ user, residueDeals, updateResidueDealStatus }) {
  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Authorized Residue Offtake Buyer Desk</h3>
          <div className="pf-verify-strip">
            <span className="pf-verify-pill organic">{user.facilityCode || 'CBG-VERIFIED'} • Offtake Buyer</span>
          </div>
        </div>
        <Link to="/kisan-hub" className="simple-secondary btn-sm">
          Open Field Hub
        </Link>
      </div>

      <dl className="pf-details-grid">
        <div><dt>Facility</dt><dd>{user.facilityName || user.name}</dd></div>
        <div><dt>Offtake Category</dt><dd>{user.buyerCategory || 'CBG / Bio-CNG'}</dd></div>
        <div><dt>Zone</dt><dd>{user.district || 'Ludhiana'}, {user.state || 'Punjab'}</dd></div>
      </dl>

      <p className="pf-sub-label">Incoming Residue Lots ({residueDeals.length})</p>
      {residueDeals.length > 0 ? (
        residueDeals.map((d) => (
          <div key={d.id} className="pf-list-row">
            <div>
              <strong>{d.farmerName || 'Kisan Grower'} — {d.tonnes} Tonnes ({d.crop})</strong>
              <span className="simple-muted">
                {d.pickupWindow} • Net ₹{(d.netPayout || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <select
              aria-label={`Deal status for ${d.id}`}
              className="pf-status-select"
              value={d.status}
              onChange={(e) => updateResidueDealStatus(d.id, e.target.value)}
            >
              <option value="Open for Offers">Open for Offers</option>
              <option value="Pickup Requested">Pickup Requested</option>
              <option value="Slot Confirmed">Slot Confirmed</option>
            </select>
          </div>
        ))
      ) : (
        <p className="simple-muted">No incoming residue offers yet.</p>
      )}
    </div>
  );
}

function SchemesTrackerSection({ savedSchemes, schemeApplications, updateSchemeStatus, toggleSaveScheme }) {
  const [allSchemes, setAllSchemes] = useState([]);

  useEffect(() => {
    fetch('./Schemes.json')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAllSchemes(data);
      })
      .catch(() => {});
  }, []);

  const bookmarked = allSchemes.filter((s) => savedSchemes.includes(s.id));

  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Saved Schemes &amp; Eligibility Tracker</h3>
          <span className="simple-muted">Bookmark schemes on Govt Schemes and track document readiness here.</span>
        </div>
        <Link to="/schemes" className="simple-secondary btn-sm">
          Browse Govt Schemes
        </Link>
      </div>

      {bookmarked.length > 0 ? (
        bookmarked.map((scheme) => {
          const readiness = schemeApplications[scheme.id] || 'Documents Pending';
          return (
            <div key={scheme.id} className="pf-list-row">
              <div>
                <strong>{scheme.name}</strong>
                <span className="simple-muted">{scheme.state} • {scheme.benefit}</span>
              </div>
              <div className="pf-scheme-controls">
                <select
                  aria-label={`Readiness for ${scheme.name}`}
                  className="pf-status-select"
                  value={readiness}
                  onChange={(e) => updateSchemeStatus(scheme.id, e.target.value)}
                >
                  <option value="Documents Pending">Documents Pending</option>
                  <option value="Ready to Apply">Ready to Apply</option>
                  <option value="Submitted">Submitted</option>
                </select>
                <button type="button" className="pf-expand-arrow-btn" onClick={() => toggleSaveScheme(scheme.id)}>
                  Remove
                </button>
              </div>
            </div>
          );
        })
      ) : (
        <p className="simple-muted">
          No schemes bookmarked yet. Visit Govt Schemes to save PM-KISAN, PM-KUSUM, or crop insurance programs.
        </p>
      )}
    </div>
  );
}

function ResidueAndServicesSection({ residueDeals, updateResidueDealStatus, serviceBookings }) {
  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Residue Offtake Deals &amp; Farm Service Sessions</h3>
          <span className="simple-muted">Track direct stubble sales and confirmed tractor/labour bookings.</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/kisan-hub" className="simple-secondary btn-sm">Field Hub</Link>
          <Link to="/services" className="simple-secondary btn-sm">Book Services</Link>
        </div>
      </div>

      <p className="pf-sub-label">Active Residue Pickup &amp; Offtake Deals ({residueDeals.length})</p>
      {residueDeals.length > 0 ? (
        residueDeals.map((d) => (
          <div key={d.id} className="pf-list-row">
            <div>
              <strong>{d.buyerName}</strong>
              <span className="simple-muted">
                {d.tonnes} Tonnes ({d.crop}) • Net ₹{(d.netPayout || 0).toLocaleString('en-IN')} • {d.pickupWindow}
              </span>
            </div>
            <select
              aria-label={`Deal status for ${d.id}`}
              className="pf-status-select"
              value={d.status}
              onChange={(e) => updateResidueDealStatus(d.id, e.target.value)}
            >
              <option value="Open for Offers">Open for Offers</option>
              <option value="Pickup Requested">Pickup Requested</option>
              <option value="Slot Confirmed">Slot Confirmed</option>
            </select>
          </div>
        ))
      ) : (
        <p className="simple-muted">No residue pickup deals yet. Compare buyers on Field Hub.</p>
      )}

      <p className="pf-sub-label">Confirmed Machinery &amp; Crew Sessions ({serviceBookings.length})</p>
      {serviceBookings.length > 0 ? (
        serviceBookings.map((b) => (
          <div key={b.id} className="pf-list-row">
            <div>
              <strong>{b.providerName}</strong>
              <span className="simple-muted">
                {b.date} • {b.slotLabel} • {b.acres} Acres ({b.driverMode})
              </span>
            </div>
            <div className="pf-scheme-controls">
              <strong>₹{(b.totalCost || 0).toLocaleString('en-IN')}</strong>
              <span className="pf-status-tag">{b.status}</span>
            </div>
          </div>
        ))
      ) : (
        <p className="simple-muted">No tractor or labour sessions booked yet. Check Farm Services for best-slot rates.</p>
      )}
    </div>
  );
}

function AdvisoryVaultSection({ user, consultations, farmNotes }) {
  const [search, setSearch] = useState('');
  const myTickets = consultations.filter(
    (t) => t.farmerId === user.id || t.farmerName === user.name || !t.farmerId
  );

  const q = search.trim().toLowerCase();
  const filteredTickets = myTickets.filter(
    (t) =>
      !q ||
      (t.crop || '').toLowerCase().includes(q) ||
      (t.recommendation || '').toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q)
  );

  return (
    <div className="simple-panel">
      <div className="pf-section-row">
        <div>
          <h3>Consultation History &amp; Advisory Vault</h3>
          <span className="simple-muted">Revisit past NPK schedules, diagnostic reports, and seasonal stubble notes.</span>
        </div>
        <Link to="/consultation" className="simple-secondary btn-sm">
          New Consultation
        </Link>
      </div>

      <input
        type="text"
        className="form-control pf-vault-search"
        placeholder="Search past crop reports, NPK dosages, or seasonal notes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {farmNotes.length > 0 && (
        <>
          <p className="pf-sub-label">Seasonal &amp; Residue Notes ({farmNotes.length})</p>
          {farmNotes.map((n) => (
            <div key={n.id} className="pf-vault-note">
              <div className="pf-vault-note-head">
                <strong>{n.title}</strong>
                <span className="simple-muted">{n.date}</span>
              </div>
              <p>{n.detail}</p>
            </div>
          ))}
        </>
      )}

      <p className="pf-sub-label">Diagnostic &amp; NPK Advisory Archive ({filteredTickets.length})</p>
      {filteredTickets.length > 0 ? (
        filteredTickets.map((t) => <ConsultTicketCard key={t.id} ticket={t} viewAs="client" />)
      ) : (
        <p className="simple-muted">No matching consultation reports in your vault.</p>
      )}
    </div>
  );
}

function ConsultantSection({ user, consultations }) {
  const [tab, setTab] = useState('profile');
  const mine = consultations.filter((t) => t.assignedConsultantId === user.id || t.assignedConsultant === user.name);
  const resolvedStatuses = ['Advisory Dispatched', 'Report Ready', 'Follow-Up Due', 'Resolved', 'Declined'];
  const pending = mine.filter((t) => !resolvedStatuses.includes(t.status));
  const resolved = mine.filter((t) => resolvedStatuses.includes(t.status));
  const specs = Array.isArray(user.specializations)
    ? user.specializations
    : (user.agronomicSpecialties || '').split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="simple-panel">
      <div className="pf-section-row"><h3>Consultant Workbench &amp; Credentials</h3></div>
      <div className="simple-tabs">
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>Credentials</button>
        <button className={tab === 'pending' ? 'active' : ''} onClick={() => setTab('pending')}>Pending ({pending.length})</button>
        <button className={tab === 'resolved' ? 'active' : ''} onClick={() => setTab('resolved')}>Resolved ({resolved.length})</button>
      </div>
      {tab === 'profile' && (
        <dl className="pf-details-grid">
          <div><dt>Designation</dt><dd>{user.designation || user.title || '—'}</dd></div>
          <div><dt>Institution</dt><dd>{user.institution || '—'}</dd></div>
          <div><dt>Experience</dt><dd>{user.experience ? `${user.experience}` : '—'}</dd></div>
          <div style={{ gridColumn: '1 / -1' }}><dt>Specialties</dt><dd className="cc-tags">{specs.map((s) => <span key={s} className="cc-tag">{s}</span>)}</dd></div>
        </dl>
      )}
      {tab === 'pending' && (pending.length ? pending.map((t) => <ConsultTicketCard key={t.id} ticket={t} viewAs="consultant" />) : <p className="simple-muted">No pending cases.</p>)}
      {tab === 'resolved' && (resolved.length ? resolved.map((t) => <ConsultTicketCard key={t.id} ticket={t} viewAs="consultant" />) : <p className="simple-muted">No resolved cases.</p>)}
    </div>
  );
}

function AuthForm({ requestedRole, redirectPath }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('signin');
  const [selectedRole, setSelectedRole] = useState(requestedRole || 'kisan');
  const [form, setForm] = useState({});
  const [error, setError] = useState(null);

  const validateEmailOrPhone = (value) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10}$/;
    return emailRegex.test(value) || phoneRegex.test(value);
  };

  const handleLoadRoleDemo = (roleKey) => {
    setSelectedRole(roleKey);
    const match = ROLE_LOGIN_HINTS.find((r) => r.key === roleKey);
    if (match) {
      setMode('signin');
      setForm({ emailOrPhone: match.contact, password: match.pass });
      setError(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    const contact = form.emailOrPhone?.trim();
    if (!validateEmailOrPhone(contact)) {
      setError('Please enter a valid email address or 10-digit phone number.');
      return;
    }
    if (mode === 'register' && form.password?.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    try {
      if (mode === 'signin') {
        const loggedUser = login(null, form);
        const userRoles = loggedUser?.roles || [loggedUser?.role];
        if (requestedRole && !userRoles.includes(requestedRole)) {
          setError(`Signed in as ${loggedUser.name}, which does not have "${requestedRole.replace('_', ' ')}" authorization. Add that role below or sign in with an authorized account.`);
          return;
        }
        if (redirectPath) navigate(redirectPath);
      } else {
        register('kisan', form);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="simple-panel auth-panel">
      <h2>{mode === 'signin' ? 'Role-Based Sign In' : 'Register Kisan Profile'}</h2>
      {requestedRole && (
        <p className="pf-auth-redirect-note">
          Authorization required for <strong>{requestedRole.replace('_', ' ')}</strong> access.
        </p>
      )}
      <div className="simple-tabs">
        <button type="button" className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError(null); }}>Sign In</button>
        <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(null); }}>Register</button>
      </div>

      {mode === 'signin' && (
        <div className="pf-role-login-bar">
          <span className="pf-role-login-label">Quick Demo Role Login:</span>
          <div className="pf-role-login-pills">
            {ROLE_LOGIN_HINTS.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`pf-plot-pill ${selectedRole === r.key ? 'active' : ''}`}
                onClick={() => handleLoadRoleDemo(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p style={{ color: '#dc2626', fontSize: '0.88rem', margin: '0 0 14px' }}>{error}</p>}
      <form className="simple-form" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <label>Full Name *<input className="form-control" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label>Primary Crops<input className="form-control" value={form.primaryCrops || ''} onChange={(e) => setForm({ ...form, primaryCrops: e.target.value })} /></label>
          </>
        )}
        <label>Email / Phone *<input className="form-control" value={form.emailOrPhone || ''} onChange={(e) => setForm({ ...form, emailOrPhone: e.target.value })} placeholder="name@example.com or 10-digit mobile" required /></label>
        <label>Password *<input className="form-control" type="password" value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min. 6 characters" required /></label>
        <button className="simple-primary" type="submit">{mode === 'signin' ? 'Sign In' : 'Create Account'}</button>
      </form>
    </section>
  );
}

export default function Profile() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedRole = searchParams.get('role');
  const redirectPath = searchParams.get('redirect');

  const {
    currentUser,
    consultations,
    orders,
    updateOrderStatus,
    addRoleToUser,
    updateUserProfile,
    schemeApplications,
    updateSchemeStatus,
    farmNotes,
    residueDeals,
    updateResidueDealStatus,
    serviceBookings,
    customServiceProviders,
    logout
  } = useAuth();
  const { showToast } = useToast();
  const { products, updateProductStatus, savedSchemes, toggleSaveScheme } = useMarketplace();
  const [addingRole, setAddingRole] = useState(null);

  const roles = currentUser?.roles || ['kisan'];

  if (!currentUser) {
    return (
      <div className="profile-page container">
        <AuthForm requestedRole={requestedRole} redirectPath={redirectPath} />
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="pf-hero-banner">
        <img src={heroBg} alt="Farmland banner" className="pf-hero-bg" />
        <div className="pf-hero-overlay" />
        <div className="container pf-hero-content">
          <div className="pf-hero-left">
            <div className="pf-avatar">{currentUser.name?.slice(0, 2).toUpperCase()}</div>
            <div>
              <div className="pf-role-badges">
                {roles.map((r) => <RoleBadge key={r} role={r} />)}
                {roles.includes('seller') && <span className="pf-role-badge">VERIFIED FARM</span>}
              </div>
              <h1 className="pf-hero-name">{currentUser.name}</h1>
              <p className="pf-hero-location">
                {currentUser.district || 'Ludhiana'}, {currentUser.state || 'Punjab'}
              </p>
            </div>
          </div>
          <div className="pf-hero-actions">
            {!roles.includes('kisan') && (
              <button className="simple-secondary" onClick={() => setAddingRole('kisan')}>+ Add Kisan</button>
            )}
            {!roles.includes('seller') && (
              <button className="simple-secondary" onClick={() => setAddingRole('seller')}>+ Add Seller</button>
            )}
            {!roles.includes('consultant') && (
              <button className="simple-secondary" onClick={() => setAddingRole('consultant')}>+ Add Consultant</button>
            )}
            {!roles.includes('service_provider') && (
              <button className="simple-secondary" onClick={() => setAddingRole('service_provider')}>+ Add Service Provider</button>
            )}
            {!roles.includes('residue_buyer') && (
              <button className="simple-secondary" onClick={() => setAddingRole('residue_buyer')}>+ Add Residue Buyer</button>
            )}
            <button className="pf-signout-btn" onClick={logout}>Sign Out</button>
          </div>
        </div>
      </div>

      <div className="container pf-body">
        {requestedRole && !roles.includes(requestedRole) && (
          <div className="pf-access-banner">
            <span>
              You need the <strong>{requestedRole.replace('_', ' ')}</strong> role to access that workspace.
            </span>
            <button type="button" className="simple-primary btn-sm" onClick={() => setAddingRole(requestedRole)}>
              Register as {requestedRole.replace('_', ' ')} Now
            </button>
          </div>
        )}

        {requestedRole && roles.includes(requestedRole) && redirectPath && (
          <div className="pf-access-banner granted">
            <span>Authorization verified for <strong>{requestedRole.replace('_', ' ')}</strong>.</span>
            <button type="button" className="simple-primary btn-sm" onClick={() => navigate(redirectPath)}>
              Continue to Authorized Workspace
            </button>
          </div>
        )}

        {roles.includes('kisan') && (
          <FarmParcelSection user={currentUser} onUpdate={updateUserProfile} showToast={showToast} />
        )}

        {roles.includes('seller') && (
          <SellerSection
            user={currentUser}
            orders={orders}
            onUpdateOrderStatus={updateOrderStatus}
            products={products}
            onUpdateListingStatus={updateProductStatus}
            showToast={showToast}
          />
        )}

        {roles.includes('service_provider') && (
          <ServiceProviderSection
            user={currentUser}
            customServiceProviders={customServiceProviders}
            serviceBookings={serviceBookings}
          />
        )}

        {roles.includes('residue_buyer') && (
          <ResidueBuyerSection
            user={currentUser}
            residueDeals={residueDeals}
            updateResidueDealStatus={updateResidueDealStatus}
          />
        )}

        <SchemesTrackerSection
          savedSchemes={savedSchemes}
          schemeApplications={schemeApplications}
          updateSchemeStatus={updateSchemeStatus}
          toggleSaveScheme={toggleSaveScheme}
        />

        <AdvisoryVaultSection user={currentUser} consultations={consultations} farmNotes={farmNotes} />

        <ResidueAndServicesSection
          residueDeals={residueDeals}
          updateResidueDealStatus={updateResidueDealStatus}
          serviceBookings={serviceBookings}
        />

        {roles.includes('consultant') && (
          <ConsultantSection user={currentUser} consultations={consultations} />
        )}
      </div>

      {addingRole && (
        <AddRoleModal
          roleType={addingRole}
          onClose={() => setAddingRole(null)}
          onAdd={(role, details) => {
            addRoleToUser(role, details);
            showToast(`Registered as ${role.replace('_', ' ')}!`, 'success');
          }}
        />
      )}
    </div>
  );
}
