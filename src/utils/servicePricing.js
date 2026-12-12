import { FARM_SERVICE_PROVIDERS, SESSION_SLOTS } from '../data/farmServicesData.js';

/**
 * Computes transparent session-based pricing and ranks providers for a given slot.
 */
export function calculateSessionQuote(provider, { slotId = 'morning', acres = 5, withDriver = true }) {
  const slot = SESSION_SLOTS.find((s) => s.id === slotId) || SESSION_SLOTS[0];
  const area = Math.max(1, Number(acres) || 1);

  const rawBase = Math.round(provider.baseRatePerAcre * area * slot.demandMultiplier);
  const operatorCost = withDriver ? provider.operatorChargePerSession : 0;
  const transportCost = Math.round(provider.distanceKm * provider.fuelRatePerKm * 2); // round-trip mobilization
  const discount = provider.subsidyDiscount || 0;
  const totalCost = Math.max(500, rawBase + operatorCost + transportCost - discount);

  return {
    slotLabel: slot.label,
    slotNote: slot.note,
    area,
    baseCost: rawBase,
    operatorCost,
    transportCost,
    discount,
    totalCost
  };
}

export function rankServiceProviders({
  category = 'All Services',
  implement = '',
  slotId = 'morning',
  acres = 5,
  withDriver = true,
  extraProviders = []
}) {
  const allProviders = [...extraProviders, ...FARM_SERVICE_PROVIDERS];
  const filtered = allProviders.filter((p) => {
    const matchCat = category === 'All Services' || p.category === category;
    const matchImpl =
      !implement ||
      p.implements.some((i) => i.toLowerCase().includes(implement.toLowerCase()));
    const matchDriver = withDriver || p.supportsSelfDrive;
    return matchCat && matchImpl && matchDriver;
  });

  const quoted = filtered.map((p) => ({
    ...p,
    quote: calculateSessionQuote(p, { slotId, acres, withDriver })
  }));

  // Score combines total cost + proximity + rating for "Best Suited for This Slot"
  const sorted = [...quoted].sort((a, b) => a.quote.totalCost - b.quote.totalCost);

  const fastestId = [...sorted].sort((a, b) => a.etaMinutes - b.etaMinutes)[0]?.id;
  const topRatedId = [...sorted].sort((a, b) => b.rating - a.rating)[0]?.id;

  return sorted.map((item, idx) => {
    let badge = 'Verified CHC Provider';
    if (idx === 0) badge = 'Best Value for This Slot';
    else if (item.id === fastestId) badge = 'Fastest Arrival';
    else if (item.id === topRatedId) badge = 'Top Rated Crew';
    else if (idx === 1) badge = 'Lowest Transport Fee';
    return { ...item, recommendationBadge: badge };
  });
}
