// Generates the static geo datasets bundled with the app.
// Usage: node scripts/build-data.mjs <airports.csv> <all-the-cities dir>
//   airports.csv: https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv (public domain)
//   all-the-cities: npm package (GeoNames data, CC-BY 4.0)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as topojson from 'topojson-client';
import { geoCentroid, geoArea } from 'd3-geo';
import isoCountries from 'i18n-iso-countries';
import { countries as countryInfo, continents } from 'countries-list';

const require = createRequire(import.meta.url);
const [airportsCsv, citiesDir] = process.argv.slice(2);
const out = (f) => path.join('src/data', f);

// ---------- Countries ----------
const t110 = require('world-atlas/countries-110m.json');
const t50 = require('world-atlas/countries-50m.json');
const fc110 = topojson.feature(t110, t110.objects.countries);
const fc50 = topojson.feature(t50, t50.objects.countries);

const NAME_FALLBACK = { Kosovo: 'XK', 'N. Cyprus': 'CY', Somaliland: 'SO' };
function codeOf(f) {
  if (f.id && isoCountries.numericToAlpha2(f.id)) return isoCountries.numericToAlpha2(f.id);
  return NAME_FALLBACK[f.properties.name] ?? null;
}
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// Build final geometry collection: 110m shapes + 50m shapes for small countries missing at 110m.
const geoms = new Map(); // code -> geometry objects (GeoJSON)
for (const f of fc110.features) {
  const code = codeOf(f);
  if (!code) continue;
  const prev = geoms.get(code);
  geoms.set(code, prev ? mergeGeom(prev, f.geometry) : f.geometry);
}
let added50 = [];
for (const f of fc50.features) {
  const code = codeOf(f);
  if (!code || geoms.has(code)) continue;
  geoms.set(code, f.geometry);
  added50.push(code);
}
function mergeGeom(a, b) {
  const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
  return { type: 'MultiPolygon', coordinates: [...polys(a), ...polys(b)] };
}
function roundCoords(c) {
  return Array.isArray(c[0]) ? c.map(roundCoords) : [round(c[0], 2), round(c[1], 2)];
}

const features = [];
for (const [code, geometry] of geoms) {
  features.push({ type: 'Feature', id: code, properties: {}, geometry: { type: geometry.type, coordinates: roundCoords(geometry.coordinates) } });
}
fs.writeFileSync(out('world.geo.json'), JSON.stringify({ type: 'FeatureCollection', features }));

// Country metadata for every ISO country (also ones too small to draw).
function largestPolygonCentroid(g) {
  if (!g) return null;
  if (g.type === 'Polygon') return geoCentroid({ type: 'Polygon', coordinates: g.coordinates });
  let best = null, bestArea = -1;
  for (const p of g.coordinates) {
    const poly = { type: 'Polygon', coordinates: p };
    const a = geoArea(poly);
    if (a > bestArea) { bestArea = a; best = poly; }
  }
  return geoCentroid(best);
}
const CAPITAL_FALLBACK = {}; // filled from cities below for countries without a shape
const meta = {};
for (const [code, info] of Object.entries(countryInfo)) {
  const c = largestPolygonCentroid(geoms.get(code));
  meta[code] = {
    name: info.name,
    continent: info.continent,
    ...(c ? { c: [round(c[0], 2), round(c[1], 2)] } : {}),
    hasShape: geoms.has(code),
  };
}

// ---------- Cities ----------
const cities = require(path.resolve(citiesDir, 'node_modules/all-the-cities'));
const keep = cities
  .filter((c) => c.population >= 25000 || c.featureCode === 'PPLC')
  .sort((a, b) => b.population - a.population);
// GeoNames writes some Japanese and Korean cities with an administrative suffix ("Nara-shi", "Goyang-si").
// People call them "Nara" and "Goyang", so drop it. If the shorter name is already taken in that country, skip the
// suffixed duplicate. Different towns that simply share a name (two Portlands) are all kept.
const cleanCityName = (name, cc) => (cc === 'JP' ? name.replace(/-shi$/, '') : cc === 'KR' ? name.replace(/-si$/, '') : name);
const originalNames = new Set(keep.map((c) => `${c.country}|${c.name}`));
const takenNames = new Set();
const cityRows = [];
for (const c of keep) {
  const name = cleanCityName(c.name, c.country);
  const key = `${c.country}|${name}`;
  if (name !== c.name && (takenNames.has(key) || originalNames.has(key))) continue;
  takenNames.add(key);
  cityRows.push([name, c.country, round(c.loc.coordinates[1], 3), round(c.loc.coordinates[0], 3), c.population]);
}
fs.writeFileSync(out('cities.json'), JSON.stringify(cityRows));
for (const c of cities) {
  if (c.featureCode === 'PPLC' && meta[c.country] && !meta[c.country].c) {
    meta[c.country].c = [round(c.loc.coordinates[0], 2), round(c.loc.coordinates[1], 2)];
  }
}
fs.writeFileSync(out('countries.json'), JSON.stringify({ continents, countries: meta }));

// ---------- Airports ----------
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const [header, ...rows] = parseCsv(fs.readFileSync(airportsCsv, 'utf8'));
const idx = Object.fromEntries(header.map((h, i) => [h, i]));
const airports = rows
  .filter((r) => r[idx.iata_code] && /^[A-Z]{3}$/.test(r[idx.iata_code]))
  .filter((r) => ['large_airport', 'medium_airport'].includes(r[idx.type]) && r[idx.scheduled_service] === 'yes')
  .map((r) => [
    r[idx.iata_code],
    r[idx.name],
    r[idx.municipality],
    r[idx.iso_country],
    round(+r[idx.latitude_deg], 3),
    round(+r[idx.longitude_deg], 3),
    r[idx.type] === 'large_airport' ? 1 : 0,
  ]);
fs.writeFileSync(out('airports.json'), JSON.stringify(airports));

const size = (f) => (fs.statSync(out(f)).size / 1024).toFixed(0) + 'KB';
console.log('countries with shapes:', geoms.size, 'added from 50m:', added50.join(','));
console.log('no shape:', Object.entries(meta).filter(([, m]) => !m.hasShape).map(([c]) => c).join(','));
console.log('no centroid:', Object.entries(meta).filter(([, m]) => !m.c).map(([c]) => c).join(','));
console.log('cities', cityRows.length, 'airports', airports.length);
console.log(['world.geo.json', 'countries.json', 'cities.json', 'airports.json'].map((f) => f + ' ' + size(f)).join(' | '));
