// Pure helper for Open-Meteo agro-alerts (easy to unit test)
export function buildAgroAlerts({ current, daily }) {
  const alerts = [];
  const nextThree = (daily || []).slice(0, 3);
  const maxUpcomingTemp = Math.max(...nextThree.map((d) => d.maxTemp), current.temperature);
  const minUpcomingTemp = Math.min(...nextThree.map((d) => d.minTemp), current.temperature);
  const maxRainProb = Math.max(...nextThree.map((d) => d.rainProb ?? 0), 0);

  if (maxUpcomingTemp >= 38) {
    alerts.push({
      level: 'warning',
      title: 'Heat Stress Warning',
      message: `Peak ${maxUpcomingTemp}°C expected. Irrigate early morning and apply crop residue mulch.`
    });
  }
  if (minUpcomingTemp <= 4) {
    alerts.push({
      level: 'danger',
      title: 'Frost / Cold Wave Alert',
      message: `Night temperature may dip to ${minUpcomingTemp}°C. Give light evening irrigation to protect buds.`
    });
  }
  if (maxRainProb >= 60 || current.windSpeed > 18) {
    alerts.push({
      level: 'info',
      title: 'Hold Foliar Spraying',
      message:
        current.windSpeed > 18
          ? `Wind at ${current.windSpeed} km/h causes spray drift. Wait for calmer hours.`
          : `${maxRainProb}% rain chance ahead. Delay pesticide/nutrient sprays to prevent wash-off.`
    });
  }
  if (current.soilMoisture !== null && current.soilMoisture < 0.2 && current.et0 >= 4) {
    alerts.push({
      level: 'warning',
      title: 'Irrigation Window Open',
      message: `Low topsoil moisture (${current.soilMoisture} m³/m³) with ${current.et0} mm/day evapotranspiration.`
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      level: 'safe',
      title: 'Favorable Field Conditions',
      message: 'Good window for scheduled spraying, intercultural operations, and harvest drying.'
    });
  }
  return alerts;
}
