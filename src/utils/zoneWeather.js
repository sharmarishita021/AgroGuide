export async function fetchZoneWeather(zoneText, signal) {
  const raw = (zoneText || '').trim();
  if (!raw) return null;
  
  const fallback = raw.split(',')[0].trim();

  const geocode = async (q) => {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&format=json`,
      { signal }
    );
    if (!res.ok) throw new Error('Geocode failed');
    return (await res.json())?.results?.[0] || null;
  };

  const place = (await geocode(raw)) || (fallback !== raw ? await geocode(fallback) : null);
  if (!place) return null;

  const fRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,precipitation,wind_speed_10m`,
    { signal }
  );
  if (!fRes.ok) throw new Error('Forecast failed');
  const fJson = await fRes.json();
  if (!fJson?.current) return null;

  return {
    place: place.name,
    temp: fJson.current.temperature_2m,
    rain: fJson.current.precipitation ?? 0,
    wind: fJson.current.wind_speed_10m
  };
}