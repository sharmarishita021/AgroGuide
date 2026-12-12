import React, { useState, useMemo } from 'react';

export default function MandiBoard({ mandis = [], source = '', loading = false, onRefresh }) {
  const [selectedId, setSelectedId] = useState(mandis[0]?.id || '');
  const [commodityFilter, setCommodityFilter] = useState('All');

  const commodities = useMemo(() => {
    const names = Array.from(new Set(mandis.map((m) => m.commodity)));
    return ['All', ...names];
  }, [mandis]);

  const visibleMandis = useMemo(() => {
    if (commodityFilter === 'All') return mandis;
    return mandis.filter((m) => m.commodity === commodityFilter);
  }, [mandis, commodityFilter]);

  const activeMandi =
    visibleMandis.find((m) => m.id === selectedId) || visibleMandis[0] || mandis[0];

  // Build SVG polyline points for 15-day price history
  const chart = useMemo(() => {
    const series = activeMandi?.history15d || [];
    if (series.length === 0) return null;

    const prices = series.map((p) => p.modalPrice);
    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const span = Math.max(1, maxVal - minVal);
    const width = 460;
    const height = 140;
    const padX = 16;
    const padY = 18;

    const points = series.map((item, idx) => {
      const x = padX + (idx / Math.max(1, series.length - 1)) * (width - padX * 2);
      const y = height - padY - ((item.modalPrice - minVal) / span) * (height - padY * 2);
      return { ...item, x, y };
    });

    const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const firstPrice = series[0].modalPrice;
    const lastPrice = series[series.length - 1].modalPrice;
    const changePct = Math.round(((lastPrice - firstPrice) / firstPrice) * 1000) / 10;

    return { width, height, points, polyline, minVal, maxVal, changePct };
  }, [activeMandi]);

  return (
    <section className="ag-mandi-section">
      <div className="ag-mandi-top">
        <div>
          <span className="ag-section-kicker">APMC MANDI &amp; AGMARKNET FEED</span>
          <h3>Daily Mandi Benchmarks &amp; 15-Day Price Trend</h3>
          <p className="ag-mandi-source">Source: {source || 'Agmarknet Feed'}</p>
        </div>

        <div className="ag-mandi-controls">
          <select
            aria-label="Filter mandi commodity"
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="ag-mandi-select"
          >
            {commodities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            className="ag-mandi-refresh"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Refresh Prices'}
          </button>
        </div>
      </div>

      <div className="ag-mandi-grid">
        {/* Daily Price & Arrival Table */}
        <div className="ag-mandi-table-wrap">
          <table className="ag-mandi-table">
            <thead>
              <tr>
                <th>Commodity / Mandi</th>
                <th>Min – Max (₹/Qtl)</th>
                <th>Modal (₹/Qtl)</th>
                <th>Spread</th>
                <th>Arrivals</th>
              </tr>
            </thead>
            <tbody>
              {visibleMandis.map((m) => {
                const spread = m.maxPrice - m.minPrice;
                const isSelected = activeMandi?.id === m.id;
                return (
                  <tr
                    key={m.id}
                    className={isSelected ? 'selected' : ''}
                    onClick={() => setSelectedId(m.id)}
                  >
                    <td>
                      <strong>{m.commodity}</strong>
                      <small>{m.market} • {m.district}</small>
                    </td>
                    <td>₹{m.minPrice.toLocaleString('en-IN')} – ₹{m.maxPrice.toLocaleString('en-IN')}</td>
                    <td className="modal-price-cell">₹{m.modalPrice.toLocaleString('en-IN')}</td>
                    <td>₹{spread.toLocaleString('en-IN')}</td>
                    <td>{m.arrivalTonnes} T</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="ag-table-hint">Click any row to inspect its 15-day price movement chart.</p>
        </div>

        {/* 15-Day Historical Price & Trend Chart */}
        {activeMandi && chart && (
          <div className="ag-trend-card">
            <div className="ag-trend-head">
              <div>
                <span className="ag-trend-kicker">15-DAY MODAL PRICE MOVEMENT</span>
                <h4>{activeMandi.commodity} — {activeMandi.market}</h4>
              </div>
              <span className={`ag-trend-delta ${chart.changePct >= 0 ? 'up' : 'down'}`}>
                {chart.changePct >= 0 ? `+${chart.changePct}%` : `${chart.changePct}%`} (15d)
              </span>
            </div>

            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="ag-trend-svg"
              role="img"
              aria-label={`15-day price chart for ${activeMandi.commodity}`}
            >
              <polyline
                fill="none"
                stroke="#15803d"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={chart.polyline}
              />
              {chart.points.map((pt, i) => (
                <circle
                  key={pt.date}
                  cx={pt.x}
                  cy={pt.y}
                  r={i === chart.points.length - 1 ? 5 : 3}
                  fill={i === chart.points.length - 1 ? '#ca8a04' : '#15803d'}
                >
                  <title>{`${pt.date}: ₹${pt.modalPrice}/Qtl`}</title>
                </circle>
              ))}
            </svg>

            <div className="ag-trend-footer">
              <span>15d Low: <strong>₹{chart.minVal.toLocaleString('en-IN')}</strong></span>
              <span>Today Modal: <strong>₹{activeMandi.modalPrice.toLocaleString('en-IN')}/Qtl</strong></span>
              <span>15d High: <strong>₹{chart.maxVal.toLocaleString('en-IN')}</strong></span>
            </div>

            <div className="ag-trend-advice">
              <strong>Market Signal:</strong> {activeMandi.trendAdvice}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
