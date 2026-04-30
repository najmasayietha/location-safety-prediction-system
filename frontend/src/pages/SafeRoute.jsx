import React, { useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./SafeRoute.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function FitBounds({ coords }) {
  const map = useMap();
  React.useEffect(() => {
    if (coords && coords.length > 0) map.fitBounds(coords, { padding: [50, 50] });
  }, [coords, map]);
  return null;
}

const SAFETY = {
  safe:     { color: "#22c55e", label: "Safe",     desc: "Low crime rate, good lighting and manageable traffic. Safe to travel at any hour." },
  moderate: { color: "#f59e0b", label: "Moderate", desc: "Moderate activity in some areas. Exercise normal caution, especially at night." },
  danger:   { color: "#ef4444", label: "Unsafe",   desc: "Higher crime rate reported. Avoid if possible or travel with a group." },
};

export default function SafeRoute() {
  const [source,      setSource]      = useState("");
  const [destination, setDestination] = useState("");
  const [routes,      setRoutes]      = useState([]);
  const [selected,    setSelected]    = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [fitCoords,   setFitCoords]   = useState(null);
  const [srcMarker,   setSrcMarker]   = useState(null);
  const [dstMarker,   setDstMarker]   = useState(null);

  const handleSearch = async () => {
    if (!source || !destination) { alert("Please enter both locations"); return; }
    setLoading(true); setError(""); setRoutes([]); setSelected(null);
    setSrcMarker(null); setDstMarker(null);

    try {
      const res  = await fetch("http://localhost:5000/api/saferoute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, destination }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || "Failed to fetch routes"); return; }

      setRoutes(data.routes);
      if (data.sourceCoords) setSrcMarker(data.sourceCoords);
      if (data.destCoords)   setDstMarker(data.destCoords);

      if (data.routes.length > 0) {
        setSelected(0);
        setFitCoords(data.routes[0].coordinates);
      }
    } catch {
      setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectRoute = (i) => {
    setSelected(i);
    setFitCoords(routes[i].coordinates);
  };

  return (
    <div className="sr-container">

      {}
      <div className="sr-left">

        <div className="sr-header">
          <span className="sr-logo">🛡</span>
          <span className="sr-title">Safe Route</span>
        </div>

        <p className="sr-section-label">PLAN YOUR ROUTE</p>

        <div className="sr-input-group">
          <label>FROM</label>
          <div className="sr-input-box">
            <span className="sr-dot" style={{ background: "#22c55e" }}></span>
            <input value={source} onChange={e => setSource(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Enter start location" />
          </div>
        </div>

        <div className="sr-input-group">
          <label>TO</label>
          <div className="sr-input-box">
            <span className="sr-dot" style={{ background: "#ef4444" }}></span>
            <input value={destination} onChange={e => setDestination(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Enter destination" />
          </div>
        </div>

        <button className="sr-btn" onClick={handleSearch} disabled={loading}>
          {loading ? <><span className="sr-spinner"></span> Finding Routes...</> : "🔵 Find All Routes"}
        </button>

        {error && <p className="sr-error">{error}</p>}

        {}
        {routes.length > 0 && selected !== null && (() => {
          const r   = routes[selected];
          const cfg = SAFETY[r.safety];
          return (
            <div className="sr-suggested">
              <p className="sr-section-label" style={{ color: "#a5b4fc" }}>✦ SUGGESTED SAFEST ROUTE</p>
              <p className="sr-suggested-title">
                <span className="sr-dot" style={{ background: cfg.color }}></span>
                Route {selected + 1} – {cfg.label}
              </p>
              <p className="sr-suggested-meta">
                Safety Score <strong style={{ color: cfg.color }}>{r.score}/100</strong>
                &nbsp;·&nbsp;{r.distance} km &nbsp;·&nbsp;{r.duration} min
              </p>
              <p className="sr-suggested-desc">{cfg.desc}</p>
              <button className="sr-gmaps-main" onClick={() => window.open(r.googleLink, "_blank")}>
                📍 Open in Google Maps
              </button>
            </div>
          );
        })()}

        {}
        {routes.length > 0 && (
          <div className="sr-routes">
            <p className="sr-section-label">
              ALL ROUTES <span className="sr-count">{routes.length} FOUND</span>
            </p>

            {routes.map((route, i) => {
              const cfg = SAFETY[route.safety];
              return (
                <div key={i}
                  className={`sr-card ${selected === i ? "sr-card-active" : ""}`}
                  onClick={() => selectRoute(i)}>

                  <div className="sr-card-top">
                    <div className="sr-card-badges">
                      <span className="sr-route-label" style={{ background: cfg.color }}>ROUTE {i + 1}</span>
                      <span className="sr-safety-label" style={{ color: cfg.color }}>
                        <span className="sr-dot-sm" style={{ background: cfg.color }}></span>
                        {cfg.label}
                      </span>
                      {i === 0 && <span className="sr-safest">✦ SAFEST</span>}
                    </div>
                    <button className="sr-gmaps-btn"
                      onClick={e => { e.stopPropagation(); window.open(route.googleLink, "_blank"); }}>
                      Open in Google Maps
                    </button>
                  </div>

                  <div className="sr-card-stats">
                    <div className="sr-stat">
                      <span className="sr-stat-val">{route.distance} km</span>
                      <span className="sr-stat-key">DISTANCE</span>
                    </div>
                    <div className="sr-stat">
                      <span className="sr-stat-val">{route.duration} min</span>
                      <span className="sr-stat-key">DURATION</span>
                    </div>
                    <div className="sr-stat">
                      <span className="sr-stat-val" style={{ color: cfg.color }}>{route.score}/100</span>
                      <span className="sr-stat-key">SCORE</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {}
        <div className="sr-legend">
          <p className="sr-section-label">ROUTE SAFETY</p>
          <div className="sr-legend-item"><span style={{ background: "#22c55e" }}></span> Safe</div>
          <div className="sr-legend-item"><span style={{ background: "#f59e0b" }}></span> Moderate</div>
          <div className="sr-legend-item"><span style={{ background: "#ef4444" }}></span> Unsafe</div>
        </div>

      </div>

      {}
      <div className="sr-map">
        <MapContainer center={[11.0, 78.5]} zoom={7} style={{ height: "100%", width: "100%" }}>
          <TileLayer
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
/>
          {fitCoords && <FitBounds coords={fitCoords} />}
          {srcMarker && <Marker position={srcMarker}><Popup>📍 {source}</Popup></Marker>}
          {dstMarker && <Marker position={dstMarker}><Popup>🏁 {destination}</Popup></Marker>}

          {routes.map((route, i) => {
            const cfg = SAFETY[route.safety];
            return (
              <Polyline key={i} positions={route.coordinates}
                pathOptions={{ color: cfg.color, weight: selected === i ? 7 : 4, opacity: selected === i ? 1 : 0.45 }}
                eventHandlers={{ click: () => selectRoute(i) }}
              />
            );
          })}
        </MapContainer>

        {routes.length > 0 && (
          <div className="sr-map-bar">
            {routes.length} routes found
            {selected !== null && ` · Route ${selected + 1} selected`}
          </div>
        )}

        <div className="sr-map-legend">
          <p className="sr-section-label" style={{ marginBottom: 8 }}>SAFETY LEGEND</p>
          <div className="sr-legend-item"><span style={{ background: "#22c55e" }}></span> Safe</div>
          <div className="sr-legend-item"><span style={{ background: "#f59e0b" }}></span> Moderate</div>
          <div className="sr-legend-item"><span style={{ background: "#ef4444" }}></span> Unsafe</div>
        </div>
      </div>

    </div>
  );
}