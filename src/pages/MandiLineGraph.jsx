import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useMarketplace } from '../context/MarketplaceContext';

/**
 * MandiLineGraph:
 * Fetches Mandi JSON API via Context API and renders a clean SVG Line Graph
 * comparing the selected crop's prices with 5 other crops.
 */
function MandiLineGraph() {
  const { mandiCrops, mandiLoading, mandiError, fetchMandiPrices } = useMarketplace();
  const [searchParams, setSearchParams] = useSearchParams();

  const cropFromUrl = searchParams.get('crop') || '';
  const [selectedCropName, setSelectedCropName] = useState(cropFromUrl || 'Tomatoes');

  useEffect(() => {
    if (cropFromUrl) {
      setSelectedCropName(cropFromUrl);
    }
  }, [cropFromUrl]);

  const selectedCrop = useMemo(() => {
    if (mandiCrops.length === 0) return null;
    return mandiCrops.find((c) => c.name === selectedCropName) || mandiCrops[0];
  }, [mandiCrops, selectedCropName]);

  // Selected crop + 5 other crops (6 points on line graph)
  const sixCrops = useMemo(() => {
    if (!selectedCrop) return [];
    const otherFive = mandiCrops.filter((c) => c.id !== selectedCrop.id).slice(0, 5);
    return [selectedCrop, ...otherFive];
  }, [mandiCrops, selectedCrop]);

  if (mandiLoading) {
    return <div className="box-panel empty-state">Loading Mandi prices...</div>;
  }

  if (mandiError) {
    return (
      <div className="box-panel empty-state">
        <p className="error-text">{mandiError}</p>
        <button type="button" className="btn-primary" onClick={fetchMandiPrices}>
          Retry
        </button>
      </div>
    );
  }

  if (!selectedCrop) {
    return <div className="box-panel empty-state">No Mandi price data available.</div>;
  }

  const svgWidth = 680;
  const svgHeight = 270;
  const padX = 55;
  const padY = 40;

  const maxPrice = Math.max(
    ...sixCrops.map((c) => Math.max(c.mandiAvgPricePerKg, c.farmerPricePerKg))
  );
  const scaleMax = Math.ceil(maxPrice / 20) * 20 || 100;

  function getPoint(index, price) {
    const stepX = (svgWidth - padX * 2) / (sixCrops.length - 1 || 1);
    const x = padX + index * stepX;
    const usableH = svgHeight - padY * 2;
    const y = svgHeight - padY - (price / scaleMax) * usableH;
    return { x, y };
  }

  const mandiPoints = sixCrops
    .map((c, i) => {
      const pt = getPoint(i, c.mandiAvgPricePerKg);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  const farmerPoints = sixCrops
    .map((c, i) => {
      const pt = getPoint(i, c.farmerPricePerKg);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  const savings = selectedCrop.mandiAvgPricePerKg - selectedCrop.farmerPricePerKg;

  return (
    <section className="mandi-page">
      <div className="page-top-bar">
        <div>
          <h2>Mandi Price Comparison</h2>
          <p className="muted-text">
            Comparing {selectedCrop.name} against 5 other crops (₹ per kg)
          </p>
        </div>

        <div className="mandi-controls">
          <select
            value={selectedCrop.name}
            onChange={(e) => {
              setSelectedCropName(e.target.value);
              setSearchParams({ crop: e.target.value });
            }}
          >
            {mandiCrops.map((crop) => (
              <option key={crop.id} value={crop.name}>
                {crop.name} ({crop.category})
              </option>
            ))}
          </select>
          <Link to="/marketplace" className="btn-secondary">

            Back to Crops
          </Link>
        </div>
      </div>

      {/* Key Figures */}
      <div className="stats-strip mandi-strip">
        <div className="stat-item">
          <strong>₹{selectedCrop.farmerPricePerKg}/kg</strong>
          <span>Direct Farmer Price</span>
        </div>
        <div className="stat-item">
          <strong>₹{selectedCrop.mandiAvgPricePerKg}/kg</strong>
          <span>Mandi Average</span>
        </div>
        <div className="stat-item">
          <strong>₹{savings}/kg</strong>
          <span>Buyer Savings</span>
        </div>
      </div>

      {/* Line Graph */}
      <div className="box-panel">
        <div className="graph-head">
          <h3>{selectedCrop.name} vs. 5 Other Crops</h3>
          <div className="legend-row">
            <span className="legend-mandi">● Mandi Price</span>
            <span className="legend-farmer">● Direct Farmer</span>
          </div>
        </div>

        <div className="svg-scroll">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="line-chart-svg">
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = svgHeight - padY - ratio * (svgHeight - padY * 2);
              const val = Math.round(ratio * scaleMax);
              return (
                <g key={ratio}>
                  <line x1={padX} y1={y} x2={svgWidth - padX} y2={y} stroke="#e5e7eb" strokeDasharray="3 3" />
                  <text x={padX - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#6b7280">
                    ₹{val}
                  </text>
                </g>
              );
            })}

            <polyline fill="none" stroke="#d97706" strokeWidth="2.5" points={mandiPoints} />
            <polyline fill="none" stroke="#1b4332" strokeWidth="2.5" points={farmerPoints} />

            {sixCrops.map((crop, i) => {
              const mPt = getPoint(i, crop.mandiAvgPricePerKg);
              const fPt = getPoint(i, crop.farmerPricePerKg);
              const isSelected = crop.id === selectedCrop.id;

              return (
                <g key={crop.id}>
                  <circle cx={mPt.x} cy={mPt.y} r={isSelected ? 5.5 : 4} fill="#d97706" />
                  <text x={mPt.x} y={mPt.y - 10} textAnchor="middle" fontSize="11" fill="#92400e">
                    ₹{crop.mandiAvgPricePerKg}
                  </text>

                  <circle cx={fPt.x} cy={fPt.y} r={isSelected ? 5.5 : 4} fill="#1b4332" />
                  <text x={fPt.x} y={fPt.y + 17} textAnchor="middle" fontSize="11" fill="#1b4332">
                    ₹{crop.farmerPricePerKg}
                  </text>

                  <text
                    x={mPt.x}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight={isSelected ? '700' : '400'}
                    fill={isSelected ? '#111827' : '#6b7280'}
                  >
                    {crop.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 5 APMC Mandis for Selected Crop */}
      <div className="box-panel">
        <h3>{selectedCrop.name} Across 5 Mandis</h3>
        <div className="mandi-city-grid">
          {selectedCrop.mandis.map((m) => (
            <div key={m.mandi} className="mandi-city-item">
              <span className="muted-text">{m.mandi}</span>
              <strong>₹{m.price} / kg</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default MandiLineGraph;
