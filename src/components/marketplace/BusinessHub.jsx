import React, { useState } from 'react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function BusinessHub() {
  const { rfqRequests, addRfqRequest, fpoPools, contributeToPool, buyerLocation } = useMarketplace();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('rfq');
  const [rfqForm, setRfqForm] = useState({
    buyerName: currentUser?.name || '',
    buyerType: 'Kirana / Retail',
    commodity: '',
    quantity: '20',
    unit: 'Quintal',
    targetPrice: '',
    location: `${buyerLocation?.districtName || 'Bengaluru Rural'}, ${buyerLocation?.stateName || 'Karnataka'}`
  });

  const [poolInputs, setPoolInputs] = useState({});

  const handleRfqSubmit = (e) => {
    e.preventDefault();
    if (!rfqForm.commodity.trim() || Number(rfqForm.quantity) <= 0 || Number(rfqForm.targetPrice) <= 0) {
      showToast('Enter commodity, quantity, and target price.', 'warning');
      return;
    }
    addRfqRequest({
      buyerName: rfqForm.buyerName.trim() || 'Bulk Buyer',
      buyerType: rfqForm.buyerType,
      commodity: rfqForm.commodity.trim(),
      quantity: Number(rfqForm.quantity),
      unit: rfqForm.unit,
      targetPrice: Number(rfqForm.targetPrice),
      location: rfqForm.location.trim()
    });
    setRfqForm((prev) => ({ ...prev, commodity: '', targetPrice: '' }));
    showToast('Bulk RFQ posted! Local FPOs and farmers can now respond.', 'success');
  };

  const handleJoinPool = (poolId) => {
    const qty = Number(poolInputs[poolId] || 5);
    if (qty <= 0) return;
    contributeToPool(poolId, currentUser?.name || 'Local Grower', qty);
    setPoolInputs((prev) => ({ ...prev, [poolId]: '' }));
    showToast(`Added ${qty} Quintals to the FPO harvest pool!`, 'success');
  };

  return (
    <section className="ag-b2b-section">
      <div className="ag-b2b-header">
        <div>
          <span className="ag-section-kicker">B2B TRADE &amp; FPO COOPERATIVE MODE</span>
          <h3>Bulk Buyer RFQs &amp; Farmer Group Lot Pooling</h3>
          <p>
            Connect kirana stores, restaurants, and processors directly with pooled small-farmer harvests.
          </p>
        </div>

        <div className="ag-interface-switch">
          <button
            type="button"
            className={tab === 'rfq' ? 'selected' : ''}
            onClick={() => setTab('rfq')}
          >
            Bulk B2B RFQs ({rfqRequests.length})
          </button>
          <button
            type="button"
            className={tab === 'fpo' ? 'selected' : ''}
            onClick={() => setTab('fpo')}
          >
            FPO Group Pooling ({fpoPools.length})
          </button>
        </div>
      </div>

      {tab === 'rfq' ? (
        <div className="ag-b2b-grid">
          <form className="ag-rfq-form" onSubmit={handleRfqSubmit}>
            <h4>Post a Bulk Quote Request (RFQ)</h4>
            <div className="ag-form-row">
              <label>
                Buyer / Business Name
                <input
                  value={rfqForm.buyerName}
                  onChange={(e) => setRfqForm({ ...rfqForm, buyerName: e.target.value })}
                  placeholder="e.g. Sri Sai Kirana Mart"
                  required
                />
              </label>
              <label>
                Buyer Segment
                <select
                  value={rfqForm.buyerType}
                  onChange={(e) => setRfqForm({ ...rfqForm, buyerType: e.target.value })}
                >
                  <option>Kirana / Retail</option>
                  <option>HoReCa / Restaurant</option>
                  <option>Food Processor / Mill</option>
                  <option>FPO / Aggregator</option>
                </select>
              </label>
            </div>

            <div className="ag-form-row">
              <label>
                Commodity Needed *
                <input
                  value={rfqForm.commodity}
                  onChange={(e) => setRfqForm({ ...rfqForm, commodity: e.target.value })}
                  placeholder="e.g. Ragi, Nati Tomato, Rose Onion"
                  required
                />
              </label>
              <label>
                Delivery Location
                <input
                  value={rfqForm.location}
                  onChange={(e) => setRfqForm({ ...rfqForm, location: e.target.value })}
                  required
                />
              </label>
            </div>

            <div className="ag-form-row">
              <label>
                Quantity ({rfqForm.unit}) *
                <input
                  type="number"
                  min="1"
                  value={rfqForm.quantity}
                  onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                  required
                />
              </label>
              <label>
                Target Rate (₹ / {rfqForm.unit}) *
                <input
                  type="number"
                  min="1"
                  value={rfqForm.targetPrice}
                  onChange={(e) => setRfqForm({ ...rfqForm, targetPrice: e.target.value })}
                  placeholder="e.g. 4100"
                  required
                />
              </label>
            </div>

            <button type="submit" className="ag-publish-button">
              Broadcast Bulk RFQ →
            </button>
          </form>

          <div className="ag-rfq-list">
            <h4>Active Bulk Buyer Demands</h4>
            {rfqRequests.map((rfq) => (
              <article key={rfq.id} className="ag-rfq-card">
                <div className="ag-rfq-card-top">
                  <span className="ag-pin-badge">{rfq.buyerType}</span>
                  <small>{rfq.createdAt}</small>
                </div>
                <h5>{rfq.commodity} — {rfq.quantity} {rfq.unit}</h5>
                <p>
                  Buyer: <strong>{rfq.buyerName}</strong> • {rfq.location}
                </p>
                <div className="ag-rfq-bottom">
                  <span>Target: <strong>₹{Number(rfq.targetPrice).toLocaleString('en-IN')}/{rfq.unit}</strong></span>
                  <span className="ag-rfq-status">{rfq.status}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="ag-fpo-grid">
          {fpoPools.map((pool) => {
            const pct = Math.min(100, Math.round((pool.pooledQuintals / pool.targetQuintals) * 100));
            return (
              <article key={pool.id} className="ag-fpo-card">
                <div className="ag-rfq-card-top">
                  <span className="ag-pin-badge">{pool.district}</span>
                  <strong>₹{pool.agreedRate.toLocaleString('en-IN')} / Quintal</strong>
                </div>
                <h4>{pool.title}</h4>
                <p>Commodity: {pool.commodity} • {pool.contributors.length} growers joined</p>

                <div className="ag-pool-progress-wrap">
                  <div className="ag-pool-progress-bar">
                    <div className="ag-pool-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span>{pool.pooledQuintals} / {pool.targetQuintals} Quintals ({pct}%)</span>
                </div>

                <div className="ag-pool-join-row">
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty (Qtl)"
                    value={poolInputs[pool.id] ?? ''}
                    onChange={(e) => setPoolInputs({ ...poolInputs, [pool.id]: e.target.value })}
                  />
                  <button type="button" onClick={() => handleJoinPool(pool.id)}>
                    Pool Harvest Lot
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
