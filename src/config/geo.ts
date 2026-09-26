import { PUNE_AREAS, type PuneArea } from "./options";

/**
 * Rough centre of each area. Used only to ESTIMATE travel times for the
 * conflict check. Replace `travelMinutes` with real map data (e.g. a
 * distance-matrix API) later without touching anything else.
 * Every area in PUNE_AREAS must have an entry here.
 */
export const AREA_CENTRES: Record<PuneArea, { lat: number; lng: number }> = {
  Aundh: { lat: 18.558, lng: 73.8075 },
  Balewadi: { lat: 18.577, lng: 73.778 },
  Baner: { lat: 18.559, lng: 73.7868 },
  Bavdhan: { lat: 18.51, lng: 73.781 },
  Deccan: { lat: 18.517, lng: 73.841 },
  Hadapsar: { lat: 18.5089, lng: 73.926 },
  Hinjewadi: { lat: 18.5913, lng: 73.7389 },
  "Kalyani Nagar": { lat: 18.548, lng: 73.903 },
  "Karve Nagar": { lat: 18.49, lng: 73.82 },
  Kharadi: { lat: 18.551, lng: 73.94 },
  "Koregaon Park": { lat: 18.536, lng: 73.893 },
  Kothrud: { lat: 18.5074, lng: 73.8077 },
  Magarpatta: { lat: 18.515, lng: 73.929 },
  Pashan: { lat: 18.538, lng: 73.792 },
  "Pimple Saudagar": { lat: 18.599, lng: 73.798 },
  "Shivaji Nagar": { lat: 18.5308, lng: 73.8475 },
  "Viman Nagar": { lat: 18.5679, lng: 73.9143 },
  Wakad: { lat: 18.599, lng: 73.762 },
  Warje: { lat: 18.483, lng: 73.8 },
  Yerawada: { lat: 18.553, lng: 73.883 },
};

/** Roads wind; straight-line distance × this ≈ road distance. */
const ROAD_FACTOR = 1.35;
/** Typical Pune city speed with traffic, km/h. */
const CITY_SPEED_KMH = 22;
/** Getting out of the building, parking, short hops within the same area. */
const BASE_MINUTES = 8;

function straightLineKm(a: PuneArea, b: PuneArea): number {
  const p = AREA_CENTRES[a];
  const q = AREA_CENTRES[b];
  const rad = Math.PI / 180;
  const dLat = (q.lat - p.lat) * rad;
  const dLng = (q.lng - p.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Estimated door-to-door minutes between two areas (rough, for spotting clashes only). */
export function travelMinutes(from: PuneArea, to: PuneArea): number {
  const km = straightLineKm(from, to) * ROAD_FACTOR;
  return Math.round(BASE_MINUTES + (km / CITY_SPEED_KMH) * 60);
}

/** Finds an area named inside free text, e.g. "Office in Hinjewadi" → "Hinjewadi". Longest name wins. */
export function areaInText(text: string): PuneArea | null {
  const lower = text.toLowerCase();
  const hits = PUNE_AREAS.filter((a) => lower.includes(a.toLowerCase()));
  return hits.sort((a, b) => b.length - a.length)[0] ?? null;
}
