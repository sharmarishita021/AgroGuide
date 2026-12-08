import React, { useMemo } from 'react';
import { useWeather } from '../../hooks/useWeather';

export default function WeatherSellAdvisory({ buyerLocation, mandis = [], onOpenMandiTab }) {
  const { data: weather, loading } = useWeather(buyerLocation?.lat, buyerLocation?.lon);

  const advisory = useMemo(() => {
    if (!weather) return null;
    const nextThree = weather.daily?.slice(0, 3) || [];
    const maxRainProb = Math.max(...nextThree.map((d) => d.rainProb ?? 0), 0);
    const currentTemp = weather.current?.temperature ?? 28;
    const maxTemp = Math.max(...nextThree.map((d) => d.maxTemp ?? 28), currentTemp);

    const localMandi =
      mandis.find((m) => m.state === buyerLocation?.stateName) || mandis[0];
    const series = localMandi?.history15d || [];
    const priceRising =
      series.length >= 2 && series[series.length - 1].modalPrice >= series[0].modalPrice;

    if (maxRainProb >= 60) {
      return {
        badge: 'SELL EARLY / COVER STOCK',
        tone: 'warn',
        title: `Rain Alert (${maxRainProb}% chance in 72 hrs) in ${buyerLocation?.districtName}`,
        detail:
          'Unexpected showers increase moisture damage risk. Harvest & list dry produce early on Marketplace or move grain into moisture-proof storage.'
      };
    }

    if (maxTemp >= 38) {
      return {
        badge: 'HARVEST & DISPATCH EARLY',
        tone: 'warn',
        title: `Heat Spike (${maxTemp}°C forecast) in ${buyerLocation?.districtName}`,
        detail:
          'High heat accelerates perishable spoilage. List vegetables/fruits early morning for direct nearby buyers or check local APMC arrivals.'
      };
    }

    if (priceRising) {
      return {
        badge: 'HOLD / CHECK MANDI UPSIDE',
        tone: 'hold',
        title: `Clear Weather + Rising 15-Day Trend (${localMandi?.market || 'Local APMC'})`,
        detail:
          'Dry conditions support safe on-farm storage. Compare your net margin with rising mandi modal prices before accepting low bids.'
      };
    }

    return {
      badge: 'FAVORABLE TO LIST DIRECTLY',
      tone: 'sell',
      title: `Stable Micro-Climate in ${buyerLocation?.districtName}`,
      detail:
        'Good transport and drying window. List directly to nearby buyers to save 4-6% mandi commission.'
    };
  }, [weather, mandis, buyerLocation]);

  if (loading && !advisory) {
    return (
      <div className="ag-weather-advisory tone-sell">
        <span>Loading live Open-Meteo &amp; Mandi Hold-or-Sell signal...</span>
      </div>
    );
  }

  if (!advisory) return null;

  return (
    <section className={`ag-weather-advisory tone-${advisory.tone}`} aria-label="Weather-triggered Hold or Sell advisory">
      <div className="ag-wa-left">
        <span className="ag-wa-badge">{advisory.badge}</span>
        <h4>{advisory.title}</h4>
        <p>{advisory.detail}</p>
      </div>
      {onOpenMandiTab && (
        <button type="button" className="ag-wa-btn" onClick={onOpenMandiTab}>
          Compare Mandi Prices
        </button>
      )}
    </section>
  );
}
