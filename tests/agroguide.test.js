import { describe, test, expect, vi, afterEach } from 'vitest';
import { calculateDistanceKm, getProximityLabel } from '../src/utils/distance.js';
import { geocodeLocation } from '../src/utils/geocoding.js';
import { getMandiBenchmark, BENCHMARK_MANDIS } from '../src/services/mandiService.js';
import { buildAgroAlerts } from '../src/utils/weatherAlerts.js';
import { calculateResiduePlan, matchFieldTwins } from '../src/utils/fieldTwins.js';
import { rankServiceProviders } from '../src/utils/servicePricing.js';

// Helper to simulate fetch responses cleanly
const mockFetchResponse = (ok, data) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce({
      ok,
      status: ok ? 200 : 403,
      json: async () => data,
    })
  );
};

describe('agriculture utility functions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('calculates distance and proximity', () => {
    const near = calculateDistanceKm(13.2248, 77.5756, 13.2957, 77.5432);
    const far = calculateDistanceKm(13.2248, 77.5756, 30.901, 75.8573);

    expect(near).toBeLessThan(15);
    expect(far).toBeGreaterThan(1500);
    expect(getProximityLabel(near)).toBe('Nearby District (< 25 km)');
  });

  test('geocodes a PIN code and returns a mandi benchmark', async () => {
    mockFetchResponse(true, [
      {
        lat: '13.6112',
        lon: '77.5170',
        display_name: 'Gauribidanur, Karnataka, 561203, India',
        address: { postcode: '561203', state: 'Karnataka', country_code: 'in' },
      },
    ]);

    const location = await geocodeLocation('561203');
    const benchmark = getMandiBenchmark({
      title: 'Red Ragi',
      price: 4200,
      unit: 'Quintal',
      state: 'Karnataka',
    });

    expect(location.stateId).toBe('KA');
    expect(benchmark.modalPrice).toBe(BENCHMARK_MANDIS[0].modalPrice);
    expect(benchmark.pricePerQuintal).toBe(4200);
  });

  test('falls back gracefully when Nominatim API fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetchResponse(false, {});

    const location = await geocodeLocation('561203');
    expect(location.stateId).toBe('KA');
  });

  test('builds weather alerts from current conditions', () => {
    const alerts = buildAgroAlerts({
      current: { temperature: 36, windSpeed: 22, soilMoisture: 0.16, et0: 5.1 },
      daily: [{ maxTemp: 39, minTemp: 24, rainProb: 20 }],
    });

    expect(alerts.map((a) => a.title)).toEqual(
      expect.arrayContaining([
        'Heat Stress Warning',
        'Hold Foliar Spraying',
        'Irrigation Window Open',
      ])
    );
  });

  test('calculates a residue plan and matches similar fields', () => {
    const plan = calculateResiduePlan({
      crop: 'Paddy / Basmati',
      acres: 5,
      harvestDate: '2026-11-01',
    });
    const [twin] = matchFieldTwins({
      district: 'Ludhiana',
      crop: 'Wheat & Paddy',
      acres: 4.5,
    });

    expect(plan.totalTonnes).toBe(12);
    expect(plan.compostDays).toBe(22);
    expect(twin.district).toBe('Ludhiana');
    expect(twin.matchScore).toBeGreaterThanOrEqual(85);
  });

  test('ranks service providers for slot and driving preference', () => {
    const base = { category: 'Land Prep & Ploughing', implement: 'Happy Seeder', acres: 10 };

    const withDriver = rankServiceProviders({ ...base, slotId: 'morning', withDriver: true });
    const selfDrive = rankServiceProviders({ ...base, slotId: 'evening', withDriver: false });

    expect(withDriver[0].recommendationBadge).toBe('Best Value for This Slot');
    expect(selfDrive.every((p) => p.quote.operatorCost === 0)).toBe(true);

    const custom = rankServiceProviders({
      category: 'Tractors',
      slotId: 'afternoon',
      acres: 5,
      withDriver: true,
      extraProviders: [
        {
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
        },
      ],
    });

    expect(custom[0].id).toBe('srv-custom-test');
  });
});