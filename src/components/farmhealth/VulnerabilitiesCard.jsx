
import React from 'react';

export default function VulnerabilitiesCard({
  district,
  weather,
  weatherLoading,
  weatherError
}) {
  if (!district) return null;

  // Live weather readings
  const current = weather?.current;
  const forecast = weather?.daily || [];

  const temperature = Number(current?.temperature);
  const humidity = Number(current?.humidity);
  const windSpeed = Number(
    current?.windSpeed ?? current?.wind_speed
  );

  const hasTemperature = Number.isFinite(temperature);
  const hasHumidity = Number.isFinite(humidity);
  const hasWindSpeed = Number.isFinite(windSpeed);

  const validRainfall = forecast
    .map(day => Number(day.rainSum))
    .filter(value => Number.isFinite(value));

  const hasRainfall = validRainfall.length > 0;

  const fiveDayRainfall = validRainfall.reduce(
    (total, rain) => total + rain,
    0
  );

  const hasLiveData =
    hasTemperature || hasHumidity || hasWindSpeed || hasRainfall;

  // Generate live weather-based agricultural warnings
  const liveRisks = [];

  // High temperature
  if (hasTemperature && temperature >= 40) {
    liveRisks.push({
      title: 'Extreme Heat Alert',
      severity: 'High',
      description: `The current temperature is ${temperature}°C. Extreme heat can increase crop water stress.`,
      prevention: 'Monitor soil moisture, avoid unnecessary water loss and follow crop-specific irrigation recommendations.'
    });
  } else if (hasTemperature && temperature >= 35) {
    liveRisks.push({
      title: 'High Temperature Alert',
      severity: 'Moderate',
      description: `The current temperature is ${temperature}°C. High temperatures may increase crop water requirements.`,
      prevention: 'Monitor crops for heat stress and maintain appropriate soil moisture.'
    });
  }

  // High humidity
  if (hasHumidity && humidity >= 85) {
    liveRisks.push({
      title: 'High Humidity Alert',
      severity: 'Moderate',
      description: `Relative humidity is ${humidity}%. Such conditions can favour certain fungal diseases in susceptible crops.`,
      prevention: 'Inspect crops regularly for disease symptoms and avoid unnecessary overhead irrigation.'
    });
  }

  // Low temperature
  if (hasTemperature && temperature <= 5) {
    liveRisks.push({
      title: 'Low Temperature Alert',
      severity: 'Moderate',
      description: `The current temperature is ${temperature}°C. Very low temperatures may affect sensitive crops.`,
      prevention: 'Monitor sensitive crops and follow locally recommended cold-weather protection practices.'
    });
  }

  // Rainfall forecast
  if (hasRainfall && fiveDayRainfall >= 100) {
    liveRisks.push({
      title: 'Heavy Rainfall Outlook',
      severity: 'High',
      description: `${fiveDayRainfall.toFixed(1)} mm rainfall is forecast over the available five-day period. Excess rainfall may cause waterlogging.`,
      prevention: 'Inspect field drainage and monitor low-lying areas for waterlogging.'
    });
  } else if (hasRainfall && fiveDayRainfall >= 50) {
    liveRisks.push({
      title: 'Elevated Rainfall Outlook',
      severity: 'Moderate',
      description: `${fiveDayRainfall.toFixed(1)} mm rainfall is forecast over the available five-day period.`,
      prevention: 'Monitor rainfall accumulation and ensure that field drainage is functioning properly.'
    });
  }

  // Strong wind
  if (hasWindSpeed && windSpeed >= 60) {
    liveRisks.push({
      title: 'Strong Wind Alert',
      severity: 'High',
      description: `Current wind speed is ${windSpeed} km/h. Strong winds may damage crops and affect field operations.`,
      prevention: 'Monitor vulnerable crops and avoid spraying during strong winds.'
    });
  } else if (hasWindSpeed && windSpeed >= 40) {
    liveRisks.push({
      title: 'Elevated Wind Speed',
      severity: 'Moderate',
      description: `Current wind speed is ${windSpeed} km/h. Wind may increase moisture loss and affect spraying operations.`,
      prevention: 'Avoid spraying in unsuitable wind conditions and monitor soil moisture.'
    });
  }

  // Regional information comes from district data, not live weather
  const vulnerabilities = district.vulnerabilities || [];

  return (
    <div className="vulnerabilities-container">

      <div className="section-title-wrap">
        <div className="title-left">
          <span className="section-category-badge">
            DEFENSIVE AGRONOMY
          </span>

          <div>
            <h3 className="section-heading">
              Agro-Vulnerabilities &amp; Risk Defense
            </h3>

            <p className="section-sub">
              Weather-based agricultural warnings and regional challenges
              for {district.name}
            </p>
          </div>
        </div>

        <div className="groundwater-status-pill">
          <span>Regional Aquifer Status: </span>
          <strong>
            {district.groundwaterStatus || 'Not Available'}
          </strong>
        </div>
      </div>

      {/* LIVE WEATHER RISKS */}
      <div className="section-title-wrap">
        <div>
          <h4 className="section-heading">
            Live Weather Risk Analysis
          </h4>

          <p className="section-sub">
            Warnings generated from the selected district's weather data.
          </p>
        </div>
      </div>

      <div className="vulnerabilities-grid">

        {weatherLoading && (
          <p>Loading live weather risk analysis...</p>
        )}

        {!weatherLoading && weatherError && (
          <p>
            Unable to retrieve weather data. Please try refreshing the
            weather information.
          </p>
        )}

        {!weatherLoading && !weatherError && !hasLiveData && (
          <p>
            Live weather readings are currently unavailable.
            No risk assessment can be generated.
          </p>
        )}

        {!weatherLoading && !weatherError && hasLiveData && (
          <>
            {liveRisks.map((risk, idx) => (
              <div
                key={`live-${idx}`}
                className={`vuln-card severity-${risk.severity.toLowerCase()}`}
              >
                <div className="vuln-header">
                  <span className={`severity-tag ${risk.severity.toLowerCase()}`}>
                    LIVE RISK: {risk.severity}
                  </span>

                  <h4 className="vuln-title">
                    {risk.title}
                  </h4>
                </div>

                <p className="vuln-desc">
                  {risk.description}
                </p>

                <div className="vuln-prevention-box">
                  <div className="prevention-label">
                    Recommended Action / Prevention:
                  </div>

                  <p className="prevention-text">
                    {risk.prevention}
                  </p>
                </div>
              </div>
            ))}

            {liveRisks.length === 0 && (
              <p>
                No threshold-based weather alerts detected from the
                available readings. Continue monitoring field conditions.
              </p>
            )}
          </>
        )}

      </div>

      {/* LIVE WEATHER SUMMARY */}
      {hasLiveData && (
        <div className="vuln-prevention-box" style={{ marginTop: '20px' }}>
          <div className="prevention-label">
            Current Weather Readings
          </div>

          <p className="prevention-text">
            Temperature: {hasTemperature ? `${temperature}°C` : 'Unavailable'}
            {' | '}
            Humidity: {hasHumidity ? `${humidity}%` : 'Unavailable'}
            {' | '}
            Wind: {hasWindSpeed ? `${windSpeed} km/h` : 'Unavailable'}
            {' | '}
            Five-day rainfall: {hasRainfall ? `${fiveDayRainfall.toFixed(1)} mm` : 'Unavailable'}
          </p>
        </div>
      )}

      {/* REGIONAL CHALLENGES - STATIC DISTRICT DATA */}
      <h4 className="section-heading" style={{ marginTop: '28px' }}>
        Regional Agricultural Challenges
      </h4>

      <p className="section-sub">
        Based on stored regional agricultural information, not live weather readings.
      </p>

      <div className="vulnerabilities-grid">
        {vulnerabilities.length > 0 ? (
          vulnerabilities.map((vuln, idx) => (
            <div
              key={idx}
              className={`vuln-card severity-${(vuln.severity || '').toLowerCase()}`}
            >
              <div className="vuln-header">
                <span className={`severity-tag ${(vuln.severity || '').toLowerCase()}`}>
                  Regional Risk: {vuln.severity || 'Not Rated'}
                </span>

                <h4 className="vuln-title">
                  {vuln.title}
                </h4>
              </div>

              <p className="vuln-desc">
                {vuln.description}
              </p>

              <div className="vuln-prevention-box">
                <div className="prevention-label">
                  Recommended Action / Prevention:
                </div>

                <p className="prevention-text">
                  {vuln.prevention}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p>No regional agricultural challenges are available for this district.</p>
        )}
      </div>

      {/* REGIONAL SEASONAL ADVISORY */}
      {district.seasonalAdvisory && (
        <div className="seasonal-advisory-banner">
          <span className="advisory-pill-badge">
            REGIONAL SEASONAL NOTICE
          </span>

          <div>
            <strong>
              Seasonal Advisory for {district.name}:{' '}
            </strong>

            <span>{district.seasonalAdvisory}</span>
          </div>
        </div>
      )}

    </div>
  );
}
