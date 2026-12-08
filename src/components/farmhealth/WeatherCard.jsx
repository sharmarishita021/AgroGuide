import React from 'react';
import { useWeather } from '../../hooks/useWeather';

export default function WeatherCard({ district }) {
  const { data: weather, loading, error, refetch } = useWeather(district?.lat, district?.lon);

  const getMoistureLabel = (val) => {
    if (val === null || val === undefined) return 'Moderate';
    if (val < 0.18) return 'Dry — Irrigate soon';
    if (val <= 0.32) return 'Optimal root moisture';
    return 'Saturated — Hold irrigation';
  };

  return (
    <div className="weather-dashboard-card">
      <div className="weather-card-header">
        <div>
          <span className="live-pill">
            {weather?.isFallback ? 'CACHED TELEMETRY' : 'LIVE OPEN-METEO TELEMETRY'}
          </span>
          <h3 className="weather-location-title">
            {district?.name}, {district?.stateName}
          </h3>
          <p className="weather-geo-sub">
            Coordinates: {district?.lat.toFixed(2)}° N, {district?.lon.toFixed(2)}° E • Agro-Zone: {district?.climateZone}
          </p>
        </div>
        <button
          className="refresh-weather-btn"
          onClick={refetch}
          disabled={loading}
          title="Refresh live data via Open-Meteo REST API"
        >
          {loading ? 'Fetching...' : 'Refresh Telemetry'}
        </button>
      </div>

      {loading && !weather && (
        <div className="weather-loading-state">
          <div className="spinner"></div>
          <p>Connecting to Open-Meteo REST API for weather &amp; soil telemetry...</p>
        </div>
      )}

      {error && !weather && (
        <div className="weather-error-banner">
          <span className="error-title">Telemetry Error:</span>
          <span className="error-msg">{error}</span>
          <button onClick={refetch} className="btn-secondary btn-sm">Retry Connection</button>
        </div>
      )}

      {weather && (
        <div className="weather-content-wrapper">
          {/* Heat / Frost / Spray / Irrigation Advisories */}
          {weather.alerts && weather.alerts.length > 0 && (
            <div className="agro-alerts-strip">
              {weather.alerts.map((al, i) => (
                <div key={i} className={`agro-alert-pill alert-${al.level}`}>
                  <strong>{al.title}:</strong> <span>{al.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Main Current Conditions Hero */}
          <div className="current-conditions-row">
            <div className="current-temp-block">
              <div className="weather-condition-badge">
                <span className="cond-tag">Current Climate</span>
                <span className="cond-val">{weather.current.condition}</span>
              </div>
              <div className="temp-display-wrap">
                <div className="temp-degree-wrap">
                  <span className="temp-number">{weather.current.temperature}</span>
                  <span className="temp-unit">°C</span>
                </div>
                <div className="condition-status-text">
                  {weather.current.label} • Feels Like {weather.current.apparentTemperature}°C
                </div>
              </div>
            </div>

            {/* Micro Agro-Metrics Grid */}
            <div className="agro-metrics-grid">
              <div className="agro-metric-box">
                <span className="metric-tag">HUMIDITY</span>
                <span className="metric-label">Relative Moisture</span>
                <span className="metric-val">{weather.current.humidity}%</span>
                <span className="metric-hint">
                  {weather.current.humidity > 70 ? 'High fungal spore risk' : 'Optimal transpiration'}
                </span>
              </div>

              <div className="agro-metric-box">
                <span className="metric-tag">WIND SPEED</span>
                <span className="metric-label">Surface Velocity</span>
                <span className="metric-val">{weather.current.windSpeed} km/h</span>
                <span className="metric-hint">
                  {weather.current.windSpeed > 18 ? 'Avoid spray drifting' : 'Safe for foliar spray'}
                </span>
              </div>

              <div className="agro-metric-box">
                <span className="metric-tag">SOIL MOISTURE</span>
                <span className="metric-label">Topsoil (0-1 cm)</span>
                <span className="metric-val">{weather.current.soilMoisture} m³/m³</span>
                <span className="metric-hint">{getMoistureLabel(weather.current.soilMoisture)}</span>
              </div>

              <div className="agro-metric-box">
                <span className="metric-tag">EVAPOTRANSPIRATION</span>
                <span className="metric-label">Crop Water Loss (ET₀)</span>
                <span className="metric-val">{weather.current.et0} mm/day</span>
                <span className="metric-hint">
                  {weather.current.et0 >= 4.5 ? 'High water demand' : 'Moderate water loss'}
                </span>
              </div>
            </div>
          </div>

          {/* 5-Day Agricultural Weather Outlook */}
          <div className="forecast-section">
            <h4 className="forecast-title">5-Day Rainfall Probability &amp; Irrigation Outlook</h4>
            <div className="forecast-cards-grid">
              {weather.daily.map((day, idx) => (
                <div key={idx} className="forecast-day-card">
                  <span className="forecast-date">{day.date}</span>
                  <div className="forecast-condition-pill">{day.label}</div>
                  <div className="forecast-temp-range">
                    <span className="max-temp">{day.maxTemp}°C</span>
                    <span className="temp-divider">/</span>
                    <span className="min-temp">{day.minTemp}°C</span>
                  </div>
                  <span className="forecast-rain">
                    Rain: {day.rainSum} mm ({day.rainProb ?? 0}%)
                  </span>
                  <span className="forecast-et">ET₀: {day.et0 ?? 4.0} mm</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
