
import React, { useState } from 'react';
import { getCropImage } from '../../data/imagesData';

/**
 * CropsAdvice Component
 * Displays favourable crops for the selected district with:
 * - Crop name
 * - Water requirement
 * - Sowing season
 * - Expected yield
 * - Soil suitability
 * - Current weather outlook
 */
export default function CropsAdvice({
  district,
  weather,
  weatherLoading,
  weatherError
}) {
  const [filterType, setFilterType] = useState('All');

  const month = new Date().getMonth() + 1;

  let currentSeason = 'Zaid';

  if (month >= 6 && month <= 10) {
    currentSeason = 'Kharif';
  } else if (month >= 11 || month <= 3) {
    currentSeason = 'Rabi';
  }

  const crops = district?.favourableCrops || [];

  const seasonalCrops = crops.filter((crop) => {
    return (
      crop.season?.toLowerCase().includes(currentSeason.toLowerCase()) ||
      ['Annual', 'All Season', 'Horticulture', 'Perennial'].includes(crop.season)
    );
  });

  const cropTypes = [
    'All',
    ...new Set(seasonalCrops.map((crop) => crop.type))
  ];

  const filteredCrops =
    filterType === 'All'
      ? seasonalCrops
      : seasonalCrops.filter((crop) => crop.type === filterType);

  const forecast = weather?.daily || [];

  const fiveDayRainfall = forecast.reduce(
    (total, day) => total + (day.rainSum || 0),
    0
  );

  return (
    <div className="crops-advice-container">
      <div className="section-title-wrap">
        <div className="title-left">
          <span className="section-category-badge">AGRONOMY ADVISORY</span>

          <div>
            <h3 className="section-heading">
              Favourable Crops for {district?.name}
            </h3>

            <p className="section-sub">
              Current Season: {currentSeason} | {district?.climateZone} | {district?.soilType}
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        {cropTypes.length > 1 && (
          <div className="filter-tabs-row">
            {cropTypes.map((type) => (
              <button
                key={type}
                type="button"
                className={`filter-tab-pill ${filterType === type ? 'active' : ''}`}
                onClick={() => setFilterType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="condition-card" style={{ marginBottom: '20px' }}>
        <span className="condition-label">Five-Day Weather Outlook</span>

        <strong className="condition-value">
          {weatherLoading
            ? 'Loading weather...'
            : weather
              ? `${fiveDayRainfall.toFixed(1)} mm expected rainfall`
              : 'Weather data unavailable'}
        </strong>

        <span className="condition-note">
          {weatherError
            ? 'Using fallback weather data'
            : 'Based on the available weather forecast'}
        </span>
      </div>

      <div className="crops-grid">
        {filteredCrops.map((crop, idx) => {
          const cropImg = getCropImage(crop.name, crop.type);

          return (
            <div key={idx} className="crop-card">
              <div className="crop-image-wrapper">
                <img
                  src={cropImg}
                  alt={crop.name}
                  className="crop-card-image"
                  loading="lazy"
                />

                <span className="crop-type-overlay">{crop.type}</span>
              </div>

              <div className="crop-card-body">
                <div className="crop-header">
                  <h4 className="crop-name">{crop.name}</h4>

                  <span className={`water-badge water-${(crop.waterNeed || '').toLowerCase()}`}>
                    {crop.waterNeed} Water
                  </span>
                </div>

                <div className="crop-details-list">
                  <div className="detail-item">
                    <span className="detail-label">Water Requirement:</span>
                    <span className="detail-value">{crop.waterNeed}</span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Sowing Season:</span>
                    <span className="detail-value">{crop.season}</span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Expected Yield:</span>
                    <span className="detail-value highlight">{crop.yield}</span>
                  </div>

                  <div className="detail-item">
                    <span className="detail-label">Soil Suitability:</span>
                    <span className="detail-value">
                      {crop.soilSuitability || district?.soilType}
                    </span>
                  </div>
                </div>

                <div className="crop-card-footer">
                  <span className="crop-status-check">
                    Favourable for {district?.name}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCrops.length === 0 && (
        <p>No crops found for this season and category.</p>
      )}
    </div>
  );
}
