/**
 * Geocoding Utility (OpenStreetMap Nominatim + Indian Pin/Town Fallback)
 * Converts pin codes, village/taluk names, or district names into coordinates.
 */

import { DISTRICTS_DATA } from '../data/localitiesData.js';
import { calculateDistanceKm } from './distance.js';

const QUICK_LOCAL_GEOCODES = [
  { query: '561203', name: 'Doddaballapura, Bengaluru Rural', districtName: 'Bengaluru Rural', stateName: 'Karnataka', stateId: 'KA', districtId: 'ka-bengaluru', lat: 13.2957, lon: 77.5432 },
  { query: '562110', name: 'Devanahalli, Bengaluru Rural', districtName: 'Bengaluru Rural', stateName: 'Karnataka', stateId: 'KA', districtId: 'ka-bengaluru', lat: 13.2474, lon: 77.7131 },
  { query: '562123', name: 'Nelamangala, Bengaluru Rural', districtName: 'Bengaluru Rural', stateName: 'Karnataka', stateId: 'KA', districtId: 'ka-bengaluru', lat: 13.0996, lon: 77.3937 },
  { query: '562114', name: 'Hoskote, Bengaluru Rural', districtName: 'Bengaluru Rural', stateName: 'Karnataka', stateId: 'KA', districtId: 'ka-bengaluru', lat: 13.0707, lon: 77.7981 },
  { query: '560001', name: 'Bengaluru City, Karnataka', districtName: 'Bengaluru Rural', stateName: 'Karnataka', stateId: 'KA', districtId: 'ka-bengaluru', lat: 12.9716, lon: 77.5946 },
  { query: '141114', name: 'Samrala, Ludhiana', districtName: 'Ludhiana', stateName: 'Punjab', stateId: 'PB', districtId: 'pb-ludhiana', lat: 30.8364, lon: 76.1912 },
  { query: '141001', name: 'Ludhiana, Punjab', districtName: 'Ludhiana', stateName: 'Punjab', stateId: 'PB', districtId: 'pb-ludhiana', lat: 30.901, lon: 75.8573 },
  { query: '411001', name: 'Pune, Maharashtra', districtName: 'Pune', stateName: 'Maharashtra', stateId: 'MH', districtId: 'mh-pune', lat: 18.5204, lon: 73.8567 },
  { query: '132001', name: 'Karnal, Haryana', districtName: 'Karnal', stateName: 'Haryana', stateId: 'HR', districtId: 'hr-karnal', lat: 29.6857, lon: 76.9905 },
  { query: '302001', name: 'Jaipur, Rajasthan', districtName: 'Jaipur', stateName: 'Rajasthan', stateId: 'RJ', districtId: 'rj-jaipur', lat: 26.9124, lon: 75.7873 }
];

export function findNearestDistrict(lat, lon) {
  let closest = DISTRICTS_DATA[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS_DATA) {
    const dist = calculateDistanceKm(lat, lon, d.lat, d.lon);
    if (dist < bestDist) {
      bestDist = dist;
      closest = d;
    }
  }
  return closest;
}

/**
 * Resolves a free-text pin code, village, or district name using OpenStreetMap Nominatim.
 * Falls back cleanly to curated local coordinates if offline or rate-limited.
 */
export async function geocodeLocation(rawQuery) {
  const q = (rawQuery || '').trim();
  if (!q) throw new Error('Enter a pin code, village, or district name.');

  const lower = q.toLowerCase();
  const quickMatch = QUICK_LOCAL_GEOCODES.find(
    (item) => item.query === lower || item.name.toLowerCase().includes(lower)
  );

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=3&q=${encodeURIComponent(q)}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
    const results = await response.json();

    if (Array.isArray(results) && results.length > 0) {
      const top = results[0];
      const lat = Number(top.lat);
      const lon = Number(top.lon);
      const nearest = findNearestDistrict(lat, lon);
      const shortLabel = top.display_name.split(',').slice(0, 2).join(', ');
      return {
        label: shortLabel,
        districtName: shortLabel,
        stateName: nearest.stateName,
        stateId: nearest.stateId,
        districtId: nearest.id,
        lat,
        lon,
        source: 'Nominatim (OpenStreetMap)'
      };
    }
  } catch (err) {
    console.warn('Nominatim lookup fallback:', err.message);
  }

  if (quickMatch) {
    return { ...quickMatch, label: quickMatch.name, source: 'Local Pin/Town Directory' };
  }

  const districtMatch = DISTRICTS_DATA.find(
    (d) => d.name.toLowerCase().includes(lower) || d.stateName.toLowerCase().includes(lower)
  );
  if (districtMatch) {
    return {
      label: `${districtMatch.name}, ${districtMatch.stateName}`,
      districtName: districtMatch.name,
      stateName: districtMatch.stateName,
      stateId: districtMatch.stateId,
      districtId: districtMatch.id,
      lat: districtMatch.lat,
      lon: districtMatch.lon,
      source: 'District Directory'
    };
  }

  throw new Error(`Could not resolve "${q}". Try a major village, district, or 6-digit Indian pin code.`);
}
