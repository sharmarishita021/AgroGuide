import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateDistanceKm, getProximityLabel } from '../src/utils/distance.js';
import { geocodeLocation } from '../src/utils/geocoding.js';
import { getMandiBenchmark, BENCHMARK_MANDIS } from '../src/services/mandiService.js';
import { buildAgroAlerts } from '../src/utils/weatherAlerts.js';
import { calculateResiduePlan, matchFieldTwins } from '../src/utils/fieldTwins.js';
import { rankServiceProviders } from '../src/utils/servicePricing.js';

test('calculateDistanceKm orders Bengaluru Rural towns closer than Ludhiana', () => {
  const blrLat = 13.2248;
  const blrLon = 77.5756;
  const doddaballapura = calculateDistanceKm(blrLat, blrLon, 13.2957, 77.5432);
  const ludhiana = calculateDistanceKm(blrLat, blrLon, 30.901, 75.8573);

  assert.ok(doddaballapura < 15, `Expected < 15 km, got ${doddaballapura}`);
  assert.ok(ludhiana > 1500, `Expected > 1500 km, got ${ludhiana}`);
  assert.equal(getProximityLabel(doddaballapura), 'Nearby District (< 25 km)');
});

test('geocodeLocation resolves Bengaluru Rural pin code 561203', async () => {
  const res = await geocodeLocation('561203');
  assert.equal(res.stateId, 'KA');
  assert.ok(res.lat > 13 && res.lat < 14);
});

test('getMandiBenchmark compares unit prices against APMC modal per quintal', () => {
  const bench = getMandiBenchmark({
    title: 'Doddaballapura Red Ragi (Finger Millet)',
    price: 4200,
    unit: 'Quintal',
    state: 'Karnataka'
  });
  assert.equal(bench.modalPrice, BENCHMARK_MANDIS[0].modalPrice);
  assert.equal(bench.pricePerQuintal, 4200);
});

test('buildAgroAlerts generates heat and spray warnings from telemetry', () => {
  const alerts = buildAgroAlerts({
    current: { temperature: 36, windSpeed: 22, soilMoisture: 0.16, et0: 5.1 },
    daily: [{ maxTemp: 39, minTemp: 24, rainProb: 20 }]
  });
  const titles = alerts.map((a) => a.title);
  assert.ok(titles.includes('Heat Stress Warning'));
  assert.ok(titles.includes('Hold Foliar Spraying'));
  assert.ok(titles.includes('Irrigation Window Open'));
});

test('calculateResiduePlan computes paddy stubble volume and baling value', () => {
  const plan = calculateResiduePlan({ crop: 'Paddy / Basmati', acres: 5, harvestDate: '2026-11-01' });
  assert.equal(plan.totalTonnes, 12);
  assert.ok(plan.netBalingValue > 0);
  assert.equal(plan.compostDays, 22);
});

test('matchFieldTwins ranks Ludhiana peers highest for Ludhiana wheat/paddy grower', () => {
  const matches = matchFieldTwins({ district: 'Ludhiana', crop: 'Wheat & Paddy', acres: 4.5 });
  assert.equal(matches[0].district, 'Ludhiana');
  assert.ok(matches[0].matchScore >= 85);
});

test('rankServiceProviders picks Best Value for This Slot and removes driver fee in Self-Drive mode', () => {
  const withDriver = rankServiceProviders({
    category: 'Land Prep & Ploughing',
    implement: 'Happy Seeder',
    slotId: 'morning',
    acres: 10,
    withDriver: true
  });
  assert.ok(withDriver.length >= 2);
  assert.equal(withDriver[0].recommendationBadge, 'Best Value for This Slot');
  assert.ok(withDriver[0].quote.totalCost <= withDriver[1].quote.totalCost);

  const selfDrive = rankServiceProviders({
    category: 'Land Prep & Ploughing',
    implement: 'Happy Seeder',
    slotId: 'evening',
    acres: 10,
    withDriver: false
  });
  assert.ok(selfDrive.every((p) => p.supportsSelfDrive && p.quote.operatorCost === 0));

  const withCustom = rankServiceProviders({
    category: 'Tractors',
    slotId: 'afternoon',
    acres: 5,
    withDriver: true,
    extraProviders: [
      {
        id: 'srv-custom-test',
        name: 'Custom Owner 50 HP Tractor',
        category: 'Tractors',
        implements: ['Tractor Only'],
        distanceKm: 3,
        baseRatePerAcre: 900,
        operatorChargePerSession: 400,
        supportsSelfDrive: true,
        fuelRatePerKm: 15,
        subsidyDiscount: 100,
        etaMinutes: 20,
        rating: 5.0
      }
    ]
  });
  assert.equal(withCustom[0].id, 'srv-custom-test');
});
