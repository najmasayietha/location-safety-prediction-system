const express = require("express");
const router  = express.Router();
const path    = require("path");
const fs      = require("fs");

const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));



let dataset = [];

function loadDataset() {
  try {
    const csvPath = path.join(__dirname, "..", "Dataset.csv");
    const raw     = fs.readFileSync(csvPath, "utf8");
    const lines   = raw.trim().split("\n");
    const headers = lines[0].split(",").map(h => h.trim().replace(/"/g, ""));
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map(c => c.trim().replace(/"/g, ""));
      const row  = {};
      headers.forEach((h, idx) => (row[h] = cols[idx]));
      const lat   = parseFloat(row["Latitude"]);
      const lng   = parseFloat(row["Longitude"]);
      const crime = parseFloat(row["TOTAL IPC CRIMES"]);
      if (!isNaN(lat) && !isNaN(lng) && !isNaN(crime)) {
        dataset.push({ lat, lng, crime, district: row["District"], state: row["State"] });
      }
    }
    dataset.sort((a, b) => a.crime - b.crime);
    console.log(`✅ Dataset loaded: ${dataset.length} districts`);
  } catch {
    console.warn("⚠️  Dataset.csv not found — crime scoring will use neutral fallback.");
  }
}
loadDataset();

function haversineKm(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    = Math.sin(dLat / 2) ** 2 +
               Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
               Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getNearestDistrict(lat, lng) {
  if (!dataset.length) return null;
  let nearest = null, minDist = Infinity;
  for (const row of dataset) {
    const d = (row.lat - lat) ** 2 + (row.lng - lng) ** 2;
    if (d < minDist) { minDist = d; nearest = row; }
  }
  return nearest;
}

function getRouteCrime(coords) {
  if (!dataset.length) return 2500;
  const samples = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  let total = 0, count = 0;
  for (const t of samples) {
    const pt = coords[Math.floor(t * (coords.length - 1))];
    const nearest = getNearestDistrict(pt[0], pt[1]);
    if (nearest) { total += nearest.crime; count++; }
  }
  return count > 0 ? total / count : 2500;
}

async function geocode(place) {
  const res  = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      place + ", India"
    )}&format=json&limit=1`,
    { headers: { "User-Agent": "SafeZone/1.0" } }
  );
  const data = await res.json();
  if (!data.length) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
}

async function getNearbyRoads(lat, lng, radiusMeters, limit = 5) {
  try {
    const query = `
      [out:json][timeout:10];
      (
        way(around:${radiusMeters},${lat},${lng})["highway"~"^(primary|secondary|tertiary|residential|unclassified)$"];
      );
      out geom;
    `;
    const res  = await fetch("https://overpass-api.de/api/interpreter", {
      method:  "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body:    `data=${encodeURIComponent(query)}`,
    });
    const data = await res.json();

    if (!data.elements || !data.elements.length) return [];

    const points = [];
    for (const way of data.elements) {
      if (!way.geometry || way.geometry.length < 2) continue;
      const mid = way.geometry[Math.floor(way.geometry.length / 2)];
      points.push({ lat: mid.lat, lng: mid.lon });
      if (points.length >= limit) break;
    }
    return points;
  } catch {
    return [];
  }
}

async function osrmDirect(srcLng, srcLat, dstLng, dstLat) {
  try {
    // Request up to 3 alternatives from OSRM
    const url = `https://router.project-osrm.org/route/v1/driving/${srcLng},${srcLat};${dstLng},${dstLat}?overview=full&geometries=geojson&alternatives=3`;
    const res = await fetch(url, { headers: { "User-Agent": "SafeZone/1.0" } });
    return (await res.json()).routes || [];
  } catch { return []; }
}

async function osrmViaWaypoints(srcLng, srcLat, waypoints, dstLng, dstLat) {
  try {
    const wpsStr = waypoints.map(w => `${w.lng},${w.lat}`).join(";");
    const url    = `https://router.project-osrm.org/route/v1/driving/${srcLng},${srcLat};${wpsStr};${dstLng},${dstLat}?overview=full&geometries=geojson`;
    const res    = await fetch(url, { headers: { "User-Agent": "SafeZone/1.0" } });
    return (await res.json()).routes?.[0] || null;
  } catch { return null; }
}

async function scoreWithML(coords) {
  try {
    const MAX_PTS = 20;
    const step    = Math.max(1, Math.floor(coords.length / MAX_PTS));
    const sampled = [];
    for (let i = 0; i < coords.length; i += step) sampled.push(coords[i]);
    if (sampled[sampled.length - 1] !== coords[coords.length - 1])
      sampled.push(coords[coords.length - 1]);

    const res  = await fetch("http://localhost:6000/score-route", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ coordinates: sampled.map(c => [c[1], c[0]]) }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  } catch { return null; }
}

function compositeScore(avgCrime, mlResult, distanceKm, shortestKm) {
  let safetyScore;
  if (mlResult && mlResult.points_checked > 0) {
    const { safe_count, moderate_count, points_checked } = mlResult;
    safetyScore = (safe_count * 100 + moderate_count * 50) / points_checked;
  } else {
    safetyScore = Math.max(0, 100 - avgCrime / 100);
  }
  const distScore = shortestKm > 0
    ? Math.max(0, 100 - ((distanceKm - shortestKm) / shortestKm) * 100)
    : 100;
  return Math.round(0.70 * safetyScore + 0.30 * distScore);
}

function routeSimilarity(c1, c2) {
  const tPoints = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  let total = 0;
  for (const t of tPoints) {
    const p1 = c1[Math.floor(t * (c1.length - 1))];
    const p2 = c2[Math.floor(t * (c2.length - 1))];
    total += Math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2);
  }
  return total / tPoints.length;
}

function routeReachesDest(coords, dstLat, dstLng) {
  const last = coords[coords.length - 1];
  return Math.sqrt((last[0] - dstLat) ** 2 + (last[1] - dstLng) ** 2) < 0.02;
}

function buildRoutePlans(srcLat, srcLng, dstLat, dstLng, directDistKm, overpassNodes) {
  const plans = [];

  const midLat = (srcLat + dstLat) / 2;
  const midLng = (srcLng + dstLng) / 2;

  const dLat    = dstLat - srcLat;
  const dLng    = dstLng - srcLng;
  const len     = Math.sqrt(dLat ** 2 + dLng ** 2);
  const perpLat = len > 0 ? -dLng / len : 0;
  const perpLng = len > 0 ?  dLat / len : 0;
  const fwdLat  = len > 0 ?  dLat / len : 0;
  const fwdLng  = len > 0 ?  dLng / len : 0;


  const scaleFactor = Math.max(len, 0.05);
  const smallOff    = Math.min(scaleFactor * 0.30, 0.08);
  const largeOff    = Math.min(scaleFactor * 0.55, 0.12);

  plans.push({ id: "direct", waypoints: [] });

  plans.push({
    id: "arc-left",
    waypoints: [
      {
        lat: srcLat + fwdLat * len * 0.35 + perpLat * largeOff,
        lng: srcLng + fwdLng * len * 0.35 + perpLng * largeOff,
      },
      {
        lat: srcLat + fwdLat * len * 0.65 + perpLat * largeOff,
        lng: srcLng + fwdLng * len * 0.65 + perpLng * largeOff,
      },
    ],
  });

  plans.push({
    id: "arc-right",
    waypoints: [
      {
        lat: srcLat + fwdLat * len * 0.35 - perpLat * largeOff,
        lng: srcLng + fwdLng * len * 0.35 - perpLng * largeOff,
      },
      {
        lat: srcLat + fwdLat * len * 0.65 - perpLat * largeOff,
        lng: srcLng + fwdLng * len * 0.65 - perpLng * largeOff,
      },
    ],
  });

  plans.push({
    id: "north",
    waypoints: [
      { lat: midLat + perpLat * smallOff * 1.2, lng: midLng + perpLng * smallOff * 1.2 },
    ],
  });

  plans.push({
    id: "south",
    waypoints: [
      { lat: midLat - perpLat * smallOff * 1.2, lng: midLng - perpLng * smallOff * 1.2 },
    ],
  });

  plans.push({
    id: "clockwise",
    waypoints: [
      {
        lat: srcLat + fwdLat * len * 0.20 + perpLat * smallOff,
        lng: srcLng + fwdLng * len * 0.20 + perpLng * smallOff,
      },
      { lat: midLat, lng: midLng },
      {
        lat: srcLat + fwdLat * len * 0.80 - perpLat * smallOff,
        lng: srcLng + fwdLng * len * 0.80 - perpLng * smallOff,
      },
    ],
  });

  plans.push({
    id: "counter-clockwise",
    waypoints: [
      {
        lat: srcLat + fwdLat * len * 0.20 - perpLat * smallOff,
        lng: srcLng + fwdLng * len * 0.20 - perpLng * smallOff,
      },
      { lat: midLat, lng: midLng },
      {
        lat: srcLat + fwdLat * len * 0.80 + perpLat * smallOff,
        lng: srcLng + fwdLng * len * 0.80 + perpLng * smallOff,
      },
    ],
  });

  for (let i = 0; i < overpassNodes.length; i += 2) {
    const wps = [overpassNodes[i]];
    if (overpassNodes[i + 1]) wps.push(overpassNodes[i + 1]);
    plans.push({ id: `overpass-${i}`, waypoints: wps });
  }

  console.log(`Built ${plans.length} route plans`);
  return plans;
}

function buildGoogleMapsLink(coords) {
  const origin = `${coords[0][0]},${coords[0][1]}`;
  const dest   = `${coords[coords.length - 1][0]},${coords[coords.length - 1][1]}`;
  const wp1    = coords[Math.floor(coords.length * 0.33)];
  const wp2    = coords[Math.floor(coords.length * 0.66)];
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&waypoints=${wp1[0]},${wp1[1]}|${wp2[0]},${wp2[1]}&travelmode=driving`;
}

router.post("/", async (req, res) => {
  const { source, destination } = req.body;
  try {
    const [srcCoords, dstCoords] = await Promise.all([
      geocode(source),
      geocode(destination),
    ]);
    if (!srcCoords || !dstCoords)
      return res.status(400).json({ message: "Location not found" });

    const { lat: srcLat, lng: srcLng } = srcCoords;
    const { lat: dstLat, lng: dstLng } = dstCoords;
    const directDistKm = haversineKm(srcLat, srcLng, dstLat, dstLng);

    console.log(`Direct distance: ${directDistKm.toFixed(1)} km`);

    const midLat       = (srcLat + dstLat) / 2;
    const midLng       = (srcLng + dstLng) / 2;
    const searchRadius = Math.min(directDistKm * 1000 * 0.6, 8000);
    const overpassNodes = await getNearbyRoads(midLat, midLng, searchRadius, 6);
    console.log(`Overpass nodes: ${overpassNodes.length}`);

    const plans = buildRoutePlans(
      srcLat, srcLng, dstLat, dstLng, directDistKm, overpassNodes
    );

    const routeResults = await Promise.all(
      plans.map(plan =>
        plan.waypoints.length === 0
          ? osrmDirect(srcLng, srcLat, dstLng, dstLat).then(rs => rs[0] || null)
          : osrmViaWaypoints(srcLng, srcLat, plan.waypoints, dstLng, dstLat)
      )
    );

    const alternatives = await osrmDirect(srcLng, srcLat, dstLng, dstLat);
    const allRaw       = [...routeResults.filter(Boolean), ...alternatives];

    if (!allRaw.length)
      return res.status(400).json({ message: "Route not found" });

    const shortestRoadKm = Math.min(...allRaw.map(r => r.distance / 1000));
    const maxAllowedKm   = shortestRoadKm + Math.min(shortestRoadKm * 0.50, 50);
    console.log(`Shortest: ${shortestRoadKm.toFixed(1)} km | Max: ${maxAllowedKm.toFixed(1)} km`);

    const parsed = allRaw
      .map(r => ({
        coords:     r.geometry.coordinates.map(c => [c[1], c[0]]),
        distanceKm: parseFloat((r.distance / 1000).toFixed(1)),
        duration:   Math.round(r.duration / 60),
      }))
      .filter(r => routeReachesDest(r.coords, dstLat, dstLng))
      .filter(r => r.distanceKm <= maxAllowedKm);

    if (!parsed.length) {
      const fallback = alternatives
        .map(r => ({
          coords:     r.geometry.coordinates.map(c => [c[1], c[0]]),
          distanceKm: parseFloat((r.distance / 1000).toFixed(1)),
          duration:   Math.round(r.duration / 60),
        }))
        .filter(r => routeReachesDest(r.coords, dstLat, dstLng));
      if (!fallback.length)
        return res.status(400).json({ message: "Route not found" });
      parsed.push(...fallback);
    }

    parsed.sort((a, b) => b.coords.length - a.coords.length);

    const DISTINCT_DEG = Math.max(0.0003, directDistKm * 0.00005);
    const distinct     = [parsed[0]];
    for (let i = 1; i < parsed.length; i++) {
      if (distinct.every(d => routeSimilarity(d.coords, parsed[i].coords) >= DISTINCT_DEG))
        distinct.push(parsed[i]);
      if (distinct.length >= 10) break;
    }
    console.log(`Distinct routes: ${distinct.length}`);

    const minDistKm = Math.min(...distinct.map(r => r.distanceKm));
    const scored    = await Promise.all(
      distinct.map(async r => {
        const avgCrime = getRouteCrime(r.coords);
        const mlResult = await scoreWithML(r.coords);
        const score    = compositeScore(avgCrime, mlResult, r.distanceKm, minDistKm);
        return { ...r, avgCrime, score };
      })
    );
    scored.sort((a, b) => b.score - a.score);

    function pickThree(candidates, threshold) {
      const picks = [candidates[0]];
      for (let i = 1; i < candidates.length && picks.length < 3; i++) {
        if (picks.every(p => routeSimilarity(p.coords, candidates[i].coords) >= threshold))
          picks.push(candidates[i]);
      }
      return picks;
    }

    let picks = [];
    for (const t of [0.004, 0.002, 0.001, 0.0005, 0]) {
      picks = pickThree(scored, t);
      if (picks.length >= 3) break;
    }

    for (let i = 0; i < scored.length && picks.length < 3; i++) {
      if (!picks.includes(scored[i])) picks.push(scored[i]);
    }

    const meta = [
      { safety: "safe",     defaultScore: 85 },
      { safety: "moderate", defaultScore: 60 },
      { safety: "danger",   defaultScore: 35 },
    ];

    const routes = picks.map((r, i) => {
      const m = meta[i] || meta[meta.length - 1];
      console.log(`Route ${i + 1} [${m.safety}]: ${r.distanceKm} km, ${r.duration} min, score=${r.score}`);
      return {
        coordinates: r.coords,
        distance:    r.distanceKm,
        duration:    r.duration,
        safety:      m.safety,
        score:       r.score || m.defaultScore,
        googleLink:  buildGoogleMapsLink(r.coords),
      };
    });

    res.json({
      routes,
      sourceCoords: [srcLat, srcLng],
      destCoords:   [dstLat, dstLng],
      routeCount:   routes.length, 
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;