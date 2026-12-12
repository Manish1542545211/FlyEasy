import fs from 'fs';
import { searchDuffelFlights, getDuffelSeatMaps } from './server/services/duffelService.mjs';
import { normalizeDuffelOffers, normalizeDuffelSeatMaps } from './server/normalizeDuffel.mjs';

async function main() {
  const envContent = fs.readFileSync('.env.local', 'utf8');
  const token = envContent.match(/DUFFEL_ACCESS_TOKEN=(.+)/)[1].trim();

  const d = new Date();
  d.setDate(d.getDate() + 14);
  const depDate = d.toISOString().split('T')[0];

  const res = await searchDuffelFlights({ origin: 'DEL', destination: 'BOM', departureDate: depDate, passengers: 1 }, { accessToken: token });
  console.log('Total raw offers:', res.offers?.length);

  const byOwner = {};
  for (const o of res.offers || []) {
    const owner = o.owner?.name || 'Unknown';
    if (!byOwner[owner]) byOwner[owner] = [];
    byOwner[owner].push(o);
  }
  for (const [owner, offers] of Object.entries(byOwner)) {
    console.log(`${owner}: ${offers.length} offers`);
    const testOffer = offers[0];
    const smRes = await getDuffelSeatMaps(testOffer.id, { accessToken: token });
    console.log(`  -> SeatMap success: ${smRes.success}, count: ${smRes.seatMaps?.length}, error: ${smRes.error}`);
    if (smRes.seatMaps?.length > 0) {
      console.log('  -> Cabins in seatmap:', smRes.seatMaps[0].cabins?.map(c => `${c.cabin_class}: ${c.rows?.length} rows`));
      const normalizedSM = normalizeDuffelSeatMaps(smRes.seatMaps);
      console.log('  -> Normalized cabins:', normalizedSM[0]?.cabins?.map(c => `${c.cabinClass}: ${c.rows?.length} rows`));
      const firstRow = normalizedSM[0]?.cabins?.[0]?.rows?.[0];
      console.log('  -> Sample first row elements:', JSON.stringify(firstRow?.sections?.[0]?.[0]));
    }
  }
}

main().catch(console.error);
