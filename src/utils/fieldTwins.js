/**
 * Pure helpers for Stubble-to-Value planning and Peer Farmer "Field Twin" matching.
 */

export function calculateResiduePlan({ crop = 'Paddy / Basmati', acres = 4.5, harvestDate = '' }) {
  const area = Math.max(0.5, Number(acres) || 1);
  const residuePerAcre =
    crop.includes('Paddy') ? 2.4 : crop.includes('Sugarcane') ? 3.2 : 1.8;
  const totalTonnes = Math.round(area * residuePerAcre * 10) / 10;

  // Baling & bio-energy estimate (approx 80% recoverable by baler at ~₹1,500/t minus ₹650/t baling)
  const balableTonnes = Math.round(totalTonnes * 0.8 * 10) / 10;
  const netBalingValue = Math.round(balableTonnes * (1500 - 650));

  // Happy seeder savings vs conventional burn + tillage
  const seederSavings = Math.round(area * 1450);

  // Bio-decomposer timeline
  const compostDays = crop.includes('Paddy') ? 22 : 18;
  const parsedDate = harvestDate ? new Date(harvestDate) : new Date();
  const readyDate = new Date(parsedDate);
  readyDate.setDate(parsedDate.getDate() + compostDays);

  return {
    area,
    totalTonnes,
    balableTonnes,
    netBalingValue,
    seederSavings,
    compostDays,
    sowingWindow: 'Days 1 to 7 post-harvest (residual moisture ideal)',
    compostReadyDate: readyDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  };
}

export const PEER_GROWERS_DIRECTORY = [
  {
    id: 'twin-pb-1',
    alias: 'Grower #PB-402',
    block: 'Samrala Block',
    district: 'Ludhiana',
    state: 'Punjab',
    crop: 'Wheat & Basmati Paddy',
    acres: 4.5,
    soil: 'Alluvial Sandy Loam',
    note: 'Used Happy Seeder within 4 days of paddy harvest; saved 1 irrigation and avoided Yellow Rust.',
    contact: '+91 98765 11220 (Opt-in Verified)'
  },
  {
    id: 'twin-pb-2',
    alias: 'Grower #PB-219',
    block: 'Khanna Block',
    district: 'Ludhiana',
    state: 'Punjab',
    crop: 'Wheat (PBW-826) & Mustard',
    acres: 5.0,
    soil: 'Deep Alluvial Loam',
    note: 'Baled 11 tonnes of paddy straw for CBG bio-energy plant; pooling tractor transport with 3 neighbors.',
    contact: '+91 98140 55443 (Opt-in Verified)'
  },
  {
    id: 'twin-pb-3',
    alias: 'Grower #PB-308',
    block: 'Jagraon Block',
    district: 'Ludhiana',
    state: 'Punjab',
    crop: 'Paddy & Moong Dal',
    acres: 3.5,
    soil: 'Alluvial Loamy',
    note: 'Applied Pusa Bio-Decomposer + Trichoderma; soil organic carbon rose noticeably in Rabi.',
    contact: '+91 94172 33219 (Opt-in Verified)'
  },
  {
    id: 'twin-ka-1',
    alias: 'Grower #KA-114',
    block: 'Doddaballapura Block',
    district: 'Bengaluru Rural',
    state: 'Karnataka',
    crop: 'Finger Millet (Ragi) & Tomato',
    acres: 4.0,
    soil: 'Red Sandy Loam',
    note: 'Mulched tomato beds with ragi straw; cut drip irrigation cycles by 20% during dry spell.',
    contact: '+91 98450 88771 (Opt-in Verified)'
  }
];

export function matchFieldTwins({ district = 'Ludhiana', crop = '', acres = 4.5 }) {
  const targetDistrict = (district || '').toLowerCase();
  const targetCrop = (crop || '').toLowerCase();
  const targetAcres = Number(acres) || 4.5;

  return PEER_GROWERS_DIRECTORY.map((peer) => {
    let score = 55;
    if (peer.district.toLowerCase() === targetDistrict) score += 25;
    if (
      targetCrop &&
      peer.crop.toLowerCase().split(/[\s&,/()]+/).some((w) => w.length > 3 && targetCrop.includes(w))
    ) {
      score += 12;
    }
    const acreDiff = Math.abs(peer.acres - targetAcres);
    if (acreDiff <= 1) score += 8;
    else if (acreDiff <= 2.5) score += 4;

    return { ...peer, matchScore: Math.min(99, score) };
  }).sort((a, b) => b.matchScore - a.matchScore);
}
