import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateDistanceKm, getProximityLabel } from '../src/utils/distance.js';
import { geocodeLocation } from '../src/utils/geocoding.js';
import { getMandiBenchmark, BENCHMARK_MANDIS } from '../src/services/mandiService.js';
import { buildAgroAlerts } from '../src/utils/weatherAlerts.js';
import { calculateResiduePlan, matchFieldTwins } from '../src/utils/fieldTwins.js';
import { rankServiceProviders } from '../src/utils/servicePricing.js';

test('distance & proximity', () => {
  const near = calculateDistanceKm(13.2248, 77.5756, 13.2957, 77.5432);
  const far = calculateDistanceKm(13.2248, 77.5756, 30.901, 75.8573);
  assert.ok(near < 15 && far > 1500);
  assert.equal(getProximityLabel(near), 'Nearby District (< 25 km)');
});

test('geocoding & mandi benchmark', async () => {
  const geo = await geocodeLocation('561203');
  assert.equal(geo.stateId, 'KA');

  const bench = getMandiBenchmark({ title: 'Red Ragi', price: 4200, unit: 'Quintal', state: 'Karnataka' });
  assert.equal(bench.modalPrice, BENCHMARK_MANDIS[0].modalPrice);
  assert.equal(bench.pricePerQuintal, 4200);
});

test('weather alerts', () => {
  const alerts = buildAgroAlerts({
    current: { temperature: 36, windSpeed: 22, soilMoisture: 0.16, et0: 5.1 },
    daily: [{ maxTemp: 39, minTemp: 24, rainProb: 20 }],
  });
  const titles = alerts.map((a) => a.title);
  assert.ok(titles.includes('Heat Stress Warning'));
  assert.ok(titles.includes('Hold Foliar Spraying'));
  assert.ok(titles.includes('Irrigation Window Open'));
});

test('residue & field twins', () => {
  const plan = calculateResiduePlan({ crop: 'Paddy / Basmati', acres: 5, harvestDate: '2026-11-01' });
  assert.equal(plan.totalTonnes, 12);
  assert.equal(plan.compostDays, 22);

  const [twin] = matchFieldTwins({ district: 'Ludhiana', crop: 'Wheat & Paddy', acres: 4.5 });
  assert.equal(twin.district, 'Ludhiana');
  assert.ok(twin.matchScore >= 85);
});

test('service provider ranking', () => {
  const base = { category: 'Land Prep & Ploughing', implement: 'Happy Seeder', acres: 10 };
  const ranked = rankServiceProviders({ ...base, slotId: 'morning', withDriver: true });
  assert.equal(ranked[0].recommendationBadge, 'Best Value for This Slot');

  const selfDrive = rankServiceProviders({ ...base, slotId: 'evening', withDriver: false });
  assert.ok(selfDrive.every((p) => p.quote.operatorCost === 0));

  const custom = rankServiceProviders({
    category: 'Tractors',
    slotId: 'afternoon',
    acres: 5,
    withDriver: true,
    extraProviders: [{
      id: 'srv-custom-test',
      name: 'Custom Tractor',
      category: 'Tractors',
      implements: ['Tractor Only'],
      distanceKm: 3,
      baseRatePerAcre: 900,
      operatorChargePerSession: 400,
      supportsSelfDrive: true,
      fuelRatePerKm: 15,
      subsidyDiscount: 100,
      etaMinutes: 20,
      rating: 5,
    }],
  });
  assert.equal(custom[0].id, 'srv-custom-test');
});