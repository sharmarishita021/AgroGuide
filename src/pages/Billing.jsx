import React, { useState, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const METHODS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / BHIM)' },
  { id: 'Bank Transfer', label: 'Bank Transfer (NEFT / IMPS)' },
  { id: 'Cash on Field', label: 'Cash on Field / Delivery' },
  { id: 'Kisan Credit', label: 'Kisan Credit / Portal Wallet' }
];

export default function Billing() {
  const [params] = useSearchParams();
  const initialRef = params.get('ref') || '';

  const {
    currentUser: user,
    serviceBookings = [],
    residueDeals = [],
    consultations = [],
    billingRecords = [],
    saveBillingRecord
  } = useAuth();
  const { showToast } = useToast();

  const billableItems = useMemo(() => {
    const list = [];
    serviceBookings.forEach((b) => list.push({
      id: b.id,
      type: 'Farm Service',
      title: `${b.providerName} (${b.implement || b.category})`,
      meta: `${b.date || ''} • ${b.acres || 1} Ac • ${b.slotLabel || ''}`,
      amount: Number(b.totalCost || 0),
      workStatus: b.workStatus || 'Pending'
    }));
    residueDeals.forEach((d) => list.push({
      id: d.id,
      type: 'Residue Deal',
      title: `${d.tonnes}T ${d.crop} → ${d.buyerName}`,
      meta: d.pickupWindow || '',
      amount: Number(d.netPayout || 0),
      workStatus: d.workStatus || 'Pending'
    }));
    consultations.forEach((c) => list.push({
      id: c.id,
      type: 'Consultation',
      title: `${c.crop} Advisory`,
      meta: c.description || '',
      amount: Number(c.fee || 500),
      workStatus: c.workStatus || 'Pending'
    }));
    return list;
  }, [consultations, residueDeals, serviceBookings]);

  const recordMap = useMemo(() => {
    const map = {};
    billingRecords.forEach((r) => {
      if (r.refId) map[r.refId] = r;
      if (r.bookingId) map[r.bookingId] = r;
      if (r.id) map[r.id] = r;
    });
    return map;
  }, [billingRecords]);

  const [selectedId, setSelectedId] = useState(() => initialRef || billableItems[0]?.id || '');
  const activeItem = useMemo(
    () => billableItems.find((i) => i.id === selectedId) || billableItems[0] || null,
    [billableItems, selectedId]
  );
  const currentBill = activeItem ? recordMap[activeItem.id] : null;

  const [method, setMethod] = useState(() => currentBill?.paymentMethod || 'UPI');
  const [mode, setMode] = useState(() => currentBill?.paymentStatus === 'Partial Paid' ? 'partial' : 'full');
  const [payInput, setPayInput] = useState(() =>
    currentBill ? String(currentBill.paidAmount ?? activeItem?.amount ?? 0) : String(activeItem?.amount ?? 0)
  );
  const [txnRef, setTxnRef] = useState(() => currentBill?.txnRef || '');
  const [remark, setRemark] = useState(() => currentBill?.remark || '');

  const selectItem = useCallback((item) => {
    setSelectedId(item.id);
    const rec = recordMap[item.id];
    setMethod(rec?.paymentMethod || 'UPI');
    setMode(rec?.paymentStatus === 'Partial Paid' ? 'partial' : 'full');
    setPayInput(rec ? String(rec.paidAmount ?? item.amount) : String(item.amount));
    setTxnRef(rec?.txnRef || '');
    setRemark(rec?.remark || '');
  }, [recordMap]);

  const totals = useMemo(() => {
    const totalBilled = billableItems.reduce((sum, it) => sum + Number(it.amount || 0), 0);
    const totalPaid = billingRecords.reduce((sum, r) => sum + Number(r.paidAmount || 0), 0);
    return {
      totalBilled,
      totalPaid,
      totalDue: Math.max(0, totalBilled - totalPaid)
    };
  }, [billableItems, billingRecords]);

  const onSaveBill = useCallback((e) => {
    e.preventDefault();
    if (!activeItem || !saveBillingRecord) return;

    const total = Number(activeItem.amount || 0);
    const rawPay = mode === 'full' ? total : Math.max(0, Math.min(total, Number(payInput) || 0));
    const due = Math.max(0, total - rawPay);
    const status = due === 0 && total > 0 ? 'Paid' : rawPay > 0 ? 'Partial Paid' : 'Unpaid';
    const invoiceId = currentBill?.invoiceId || `INV-${String(activeItem.id).slice(-6).toUpperCase()}`;

    saveBillingRecord({
      id: currentBill?.id || `bill-${activeItem.id}`,
      invoiceId,
      refId: activeItem.id,
      bookingId: activeItem.type === 'Farm Service' ? activeItem.id : undefined,
      type: activeItem.type,
      title: activeItem.title,
      farmerName: user?.name || 'Farmer',
      totalAmount: total,
      paidAmount: rawPay,
      dueAmount: due,
      paymentMethod: method,
      paymentStatus: status,
      txnRef: txnRef.trim() || `${method.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`,
      remark: remark.trim(),
      updatedAt: new Date().toISOString()
    });

    showToast(`${invoiceId}: ${status} via ${method}`, 'success');
  }, [activeItem, currentBill, method, mode, payInput, remark, saveBillingRecord, showToast, txnRef, user?.name]);

  if (!user) {
    return (
      <main className="container pf-body">
        <section className="simple-panel">
          <h2>Billing &amp; Invoices</h2>
          <p className="simple-muted">Sign in to manage invoices and payments.</p>
          <Link to="/profile" className="simple-primary btn-sm">Sign In</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container pf-body">
      <section className="simple-panel">
        <div className="pf-section-row">
          <div>
            <h2>Billing &amp; Payment Ledger</h2>
            <p className="simple-muted">Settle full or partial amounts, choose payment method, and print invoices.</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="simple-secondary btn-sm" onClick={() => window.print()}>Print</button>
            <Link to="/profile" className="simple-secondary btn-sm">Profile</Link>
          </div>
        </div>

        <div className="simple-grid" style={{ marginTop: '12px' }}>
          <div className="pf-ticket-card">
            <span className="simple-muted">Total Billed</span>
            <div><strong>₹{totals.totalBilled.toLocaleString('en-IN')}</strong></div>
          </div>
          <div className="pf-ticket-card">
            <span className="simple-muted">Paid / Settled</span>
            <div><strong>₹{totals.totalPaid.toLocaleString('en-IN')}</strong></div>
          </div>
          <div className="pf-ticket-card">
            <span className="simple-muted">Balance Due</span>
            <div><strong>₹{totals.totalDue.toLocaleString('en-IN')}</strong></div>
          </div>
        </div>
      </section>

      <section className="simple-panel">
        <h3>Billable Orders &amp; Records ({billableItems.length})</h3>
        {!billableItems.length ? (
          <p className="simple-muted">No bookings, deals, or consultations available to bill yet.</p>
        ) : (
          billableItems.map((item) => {
            const rec = recordMap[item.id];
            const isPaid = rec?.paymentStatus === 'Paid';
            return (
              <div key={item.id} className="pf-ticket-card">
                <div className="pf-ticket-card-head">
                  <div>
                    <strong>[{item.type}] {item.title}</strong>
                    <p className="pf-ticket-card-desc">
                      ₹{item.amount.toLocaleString('en-IN')} {item.meta ? `• ${item.meta}` : ''}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="pf-role-badge">
                      {isPaid ? `Paid (${rec.paymentMethod})` : rec?.paymentStatus || 'Unpaid'}
                    </span>
                    <button type="button" className="simple-secondary btn-sm" onClick={() => selectItem(item)}>
                      {activeItem?.id === item.id ? 'Selected' : 'Manage Bill'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {activeItem && (
        <section className="simple-panel">
          <div className="pf-section-row">
            <h3>Invoice Editor — {activeItem.title}</h3>
            <span className="pf-role-badge">
              {currentBill?.invoiceId || 'NEW INVOICE'} • Total ₹{activeItem.amount.toLocaleString('en-IN')}
            </span>
          </div>

          <form className="simple-form pf-section-body" onSubmit={onSaveBill}>
            <div className="simple-grid">
              <label>Payment Method
                <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
                  {METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>

              <label>Settlement Type
                <select
                  className="form-control"
                  value={mode}
                  onChange={(e) => {
                    const nextMode = e.target.value;
                    setMode(nextMode);
                    if (nextMode === 'full') setPayInput(String(activeItem.amount));
                  }}
                >
                  <option value="full">Full Payment (₹{activeItem.amount.toLocaleString('en-IN')})</option>
                  <option value="partial">Partial / Custom Amount</option>
                </select>
              </label>
            </div>

            <div className="simple-grid">
              <label>Amount Paid (₹)
                <input
                  type="number"
                  min="0"
                  max={activeItem.amount}
                  className="form-control"
                  value={mode === 'full' ? activeItem.amount : payInput}
                  disabled={mode === 'full'}
                  onChange={(e) => setPayInput(e.target.value)}
                />
              </label>

              <label>UTR / Transaction Reference
                <input
                  className="form-control"
                  value={txnRef}
                  onChange={(e) => setTxnRef(e.target.value)}
                  placeholder="Optional reference number"
                />
              </label>
            </div>

            <label>Remarks
              <input
                className="form-control"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Payment note or receipt details..."
              />
            </label>

            <button type="submit" className="simple-primary btn-sm">Save Invoice &amp; Sync</button>
          </form>
        </section>
      )}
    </main>
  );
}