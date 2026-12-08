import React, { useState } from 'react';
import Modal from '../common/Modal';
import { getMandiBenchmark } from '../../services/mandiService';

export default function MarginCalculatorModal({ isOpen, onClose, product, distanceKm = 15 }) {
  const [quantity, setQuantity] = useState(10);
  const [transportPerKm, setTransportPerKm] = useState(18);
  const [packagingFee, setPackagingFee] = useState(250);
  const [mandiCommissionPct, setMandiCommissionPct] = useState(5);

  if (!product) return null;

  const bench = getMandiBenchmark(product);
  const qty = Math.max(1, Number(quantity) || 1);
  const dist = Math.max(0, Number(distanceKm) || 0);
  const transportCost = Math.round(dist * (Number(transportPerKm) || 0));
  const packCost = Math.max(0, Number(packagingFee) || 0);

  const directGross = Math.round(qty * Number(product.price || 0));
  const directNet = directGross - transportCost - packCost;

  // Compare against APMC mandi rate per unit equivalent
  const unitRatio = bench && product.price > 0 ? bench.modalPrice / bench.pricePerQuintal : 1;
  const mandiGross = Math.round(directGross * unitRatio);
  const mandiFee = Math.round(mandiGross * ((Number(mandiCommissionPct) || 0) / 100));
  const mandiNet = mandiGross - mandiFee - transportCost;

  const advantage = directNet - mandiNet;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Landed Cost &amp; Net Margin Calculator" maxWidth="600px">
      <div className="ag-calc-body">
        <div className="ag-calc-summary-head">
          <strong>{product.title}</strong>
          <span>
            Direct Rate: ₹{product.price.toLocaleString('en-IN')}/{product.unit} • Distance: {dist} km
          </span>
        </div>

        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label" htmlFor="calc-qty">Quantity ({product.unit})</label>
            <input
              id="calc-qty"
              type="number"
              min="1"
              className="form-control"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="calc-transport">Transport Cost (₹ / km)</label>
            <input
              id="calc-transport"
              type="number"
              min="0"
              className="form-control"
              value={transportPerKm}
              onChange={(e) => setTransportPerKm(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label" htmlFor="calc-pack">Packaging &amp; Loading (₹)</label>
            <input
              id="calc-pack"
              type="number"
              min="0"
              className="form-control"
              value={packagingFee}
              onChange={(e) => setPackagingFee(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="calc-fee">APMC Mandi Commission (%)</label>
            <input
              id="calc-fee"
              type="number"
              min="0"
              max="20"
              step="0.5"
              className="form-control"
              value={mandiCommissionPct}
              onChange={(e) => setMandiCommissionPct(e.target.value)}
            />
          </div>
        </div>

        <div className="ag-calc-results-grid">
          <div className="ag-calc-box direct">
            <span>Direct AgroGuide Realization</span>
            <strong>₹{directNet.toLocaleString('en-IN')}</strong>
            <small>Gross ₹{directGross.toLocaleString('en-IN')} − Transport ₹{transportCost} − Pack ₹{packCost}</small>
          </div>
          <div className="ag-calc-box mandi">
            <span>Nearest APMC ({bench?.mandiName})</span>
            <strong>₹{mandiNet.toLocaleString('en-IN')}</strong>
            <small>Mandi Gross ₹{mandiGross.toLocaleString('en-IN')} − {mandiCommissionPct}% Fee ₹{mandiFee} − Transport ₹{transportCost}</small>
          </div>
        </div>

        <div className={`ag-calc-verdict ${advantage >= 0 ? 'positive' : 'neutral'}`}>
          {advantage >= 0
            ? `Direct sale earns +₹${advantage.toLocaleString('en-IN')} higher net margin than APMC mandi.`
            : `Mandi rate is currently ₹${Math.abs(advantage).toLocaleString('en-IN')} higher for this lot.`}
        </div>
      </div>
    </Modal>
  );
}
