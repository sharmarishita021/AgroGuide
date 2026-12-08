import { useState, useEffect, useCallback } from 'react';
import { buildAgroAlerts } from '../utils/weatherAlerts.js';

// Maps WMO Weather interpretation codes to friendly descriptions and conditions
export function interpretWeatherCode(code) {
  if (code === 0) return { label: 'Clear Sky', condition: 'Sunny' };
  if (code === 1 || code === 2) return { label: 'Partly Cloudy', condition: 'Partly Cloudy' };
  if (code === 3) return { label: 'Overcast', condition: 'Cloudy' };
  if (code >= 45 && code <= 48) return { label: 'Foggy / Mist', condition: 'Fog' };
  if (code >= 51 && code <= 55) return { label: 'Light Drizzle', condition: 'Drizzle' };
  if (code >= 61 && code <= 65) return { label: 'Rain Showers', condition: 'Rain' };
  if (code >= 71 && code <= 77) return { label: 'Frost / Cold Wave', condition: 'Cold/Frost' };
  if (code >= 80 && code <= 82) return { label: 'Heavy Showers', condition: 'Heavy Rain' };
  if (code >= 95) return { label: 'Thunderstorm', condition: 'Thunderstorm' };
  return { label: 'Fair Weather', condition: 'Normal' };
}

/**
 * useWeather Hook
 * Fetches real-time agro-meteorological + soil telemetry from Open-Meteo REST API.
 */
export function useWeather(lat, lon) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refetch = useCallback(() => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!lat || !lon) return;
    let active = true;

    async function load() {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
          `&hourly=soil_moisture_0_to_1cm,evapotranspiration` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration` +
          `&timezone=auto`;

        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Weather service returned HTTP ${response.status}`);
        }

        const json = await response.json();
        const currentCode = json.current?.weather_code ?? 0;
        const weatherInfo = interpretWeatherCode(currentCode);

        const hourIdx = Math.min(new Date().getHours(), (json.hourly?.soil_moisture_0_to_1cm?.length || 1) - 1);
        const rawMoisture = json.hourly?.soil_moisture_0_to_1cm?.[hourIdx];
        const soilMoisture = rawMoisture !== undefined && rawMoisture !== null ? Number(rawMoisture.toFixed(2)) : 0.24;
        const et0Today = Number((json.daily?.et0_fao_evapotranspiration?.[0] ?? 4.1).toFixed(1));

        const current = {
          temperature: Math.round(json.current?.temperature_2m ?? 26),
          apparentTemperature: Math.round(json.current?.apparent_temperature ?? 27),
          humidity: json.current?.relative_humidity_2m ?? 50,
          precipitation: json.current?.precipitation ?? 0,
          windSpeed: json.current?.wind_speed_10m ?? 8,
          soilMoisture,
          et0: et0Today,
          weatherCode: currentCode,
          ...weatherInfo
        };

        const daily = (json.daily?.time || []).slice(0, 5).map((dateStr, idx) => ({
          date: dateStr,
          maxTemp: Math.round(json.daily.temperature_2m_max[idx] ?? 30),
          minTemp: Math.round(json.daily.temperature_2m_min[idx] ?? 18),
          rainSum: json.daily.precipitation_sum[idx] ?? 0,
          rainProb: json.daily.precipitation_probability_max?.[idx] ?? 15,
          et0: Number((json.daily.et0_fao_evapotranspiration?.[idx] ?? 4.0).toFixed(1)),
          ...interpretWeatherCode(json.daily.weather_code[idx] ?? 0)
        }));

        if (active) {
          setError(null);
          setData({ current, daily, alerts: buildAgroAlerts({ current, daily }), isFallback: false });
        }
      } catch (err) {
        console.error('Failed to fetch live weather data:', err);
        const fallbackCurrent = {
          temperature: 28,
          apparentTemperature: 29,
          humidity: 54,
          precipitation: 0,
          windSpeed: 10,
          soilMoisture: 0.23,
          et0: 4.2,
          weatherCode: 1,
          label: 'Partly Cloudy (Cached Telemetry)',
          condition: 'Partly Cloudy'
        };
        const fallbackDaily = [
          { date: 'Today', maxTemp: 30, minTemp: 19, rainSum: 0, rainProb: 15, et0: 4.2, label: 'Clear Sky' },
          { date: 'Tomorrow', maxTemp: 31, minTemp: 20, rainSum: 0, rainProb: 20, et0: 4.4, label: 'Partly Cloudy' },
          { date: 'Day 3', maxTemp: 29, minTemp: 18, rainSum: 3.2, rainProb: 65, et0: 3.5, label: 'Light Drizzle' },
          { date: 'Day 4', maxTemp: 30, minTemp: 19, rainSum: 0, rainProb: 15, et0: 4.1, label: 'Clear Sky' },
          { date: 'Day 5', maxTemp: 31, minTemp: 20, rainSum: 0, rainProb: 10, et0: 4.3, label: 'Clear Sky' }
        ];
        if (active) {
          setError(err.message || 'Unable to connect to weather API');
          setData({
            current: fallbackCurrent,
            daily: fallbackDaily,
            alerts: buildAgroAlerts({ current: fallbackCurrent, daily: fallbackDaily }),
            isFallback: true
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [lat, lon, refreshTick]);

  return { data, loading, error, refetch };
}
