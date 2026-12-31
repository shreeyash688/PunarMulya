// "Recommended near you" ranking for the Recyclers page.
//
// Only data the backend returns is used (schemas/recycler.py has no ratings,
// reviews or handover counts): straight-line distance and whether the shop
// lists a phone number or email.

import { distanceKm, hasCoordinates } from './geo';

export const BAND_KM = 10;
export const RECOMMEND_RADIUS_KM = 50;
export const MAX_RECOMMENDED = 3;

export const hasContact = (r) => Boolean(r.contact_number?.trim() || r.email?.trim());

const byName = (a, b) => a.name.localeCompare(b.name);

/**
 * Verified recyclers ordered for someone at `location`:
 * 1. by 10 km distance band (0–10, 10–20, …)
 * 2. within a band, shops with a phone number or email first
 * 3. then by exact distance
 * Recyclers without coordinates go last, by name.
 * The first three within 50 km are recommended and numbered 1–3.
 */
export function rankRecyclers(recyclers, location) {
  const verified = recyclers.filter((r) => r.is_verified);
  const located = [];
  const unlocated = [];
  for (const r of verified) {
    if (hasCoordinates(r)) located.push({ ...r, distance: distanceKm(location, r) });
    else unlocated.push({ ...r, distance: null });
  }

  located.sort(
    (a, b) =>
      Math.floor(a.distance / BAND_KM) - Math.floor(b.distance / BAND_KM) ||
      Number(hasContact(b)) - Number(hasContact(a)) ||
      a.distance - b.distance ||
      byName(a, b),
  );
  unlocated.sort(byName);

  let rank = 0;
  const ordered = [...located, ...unlocated].map((r) => {
    if (rank < MAX_RECOMMENDED && r.distance !== null && r.distance <= RECOMMEND_RADIUS_KM) {
      rank += 1;
      return { ...r, rank };
    }
    return { ...r, rank: null };
  });

  return {
    ordered,
    recommended: ordered.filter((r) => r.rank),
    nearest: ordered.find((r) => r.distance !== null) ?? null,
  };
}

/** "about 4 km away"; under 1 km reads "less than 1 km away". */
export function aboutDistance(km) {
  if (km < 1) return 'less than 1 km away';
  return `about ${Math.round(km).toLocaleString('en-IN')} km away`;
}

export const CITY_MAX_RECOMMENDED = 2;

/**
 * City search, where there is no user location and so no distance.
 * Verified shops ordered by how easy they are to reach:
 * 1. both contact details and a map location
 * 2. one of the two
 * 3. neither (never recommended)
 * then by name. The top one is recommended, then one more if it has at least
 * contact details or a map location.
 */
export function rankCityRecyclers(recyclers) {
  const score = (r) => Number(hasContact(r)) + Number(hasCoordinates(r));
  const ordered = recyclers
    .filter((r) => r.is_verified)
    .map((r) => ({ ...r, distance: null, score: score(r) }))
    .sort((a, b) => b.score - a.score || byName(a, b));

  let rank = 0;
  const ranked = ordered.map(({ score: s, ...r }) => {
    if (rank < CITY_MAX_RECOMMENDED && s > 0) {
      rank += 1;
      return { ...r, rank };
    }
    return { ...r, rank: null };
  });

  return { ordered: ranked, recommended: ranked.filter((r) => r.rank), nearest: null };
}
