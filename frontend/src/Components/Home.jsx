import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoHomeOutline } from "react-icons/io5";
import { CiRoute } from "react-icons/ci";
import "./Home.css";
import SOSModal from "./SOSModal";

function Home() {
  const [user, setUser] = useState(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSafetyMenu, setShowSafetyMenu] = useState(false);
  const [showSOSModal, setShowSOSModal] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined" && stored !== "null") {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.email) setUser(parsed);
      }
    } catch {
      localStorage.removeItem("user");
    }
  }, []);

  useEffect(() => {
    const close = () => {
      setShowUserMenu(false);
      setShowSafetyMenu(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
    navigate("/login");
  };

  const handleSOSClick = () => {
    if (!user) {
      alert("Please login first");
      return;
    }
    setShowSOSModal(true);
  };

  const handleSOSConfirm = async () => {
    setSosLoading(true);

    let latitude = null;
    let longitude = null;

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 10000,
          enableHighAccuracy: true,
        });
      });

      latitude = position.coords.latitude;
      longitude = position.coords.longitude;

      console.log("📍 Location fetched:", latitude, longitude);

    } catch (geoError) {
      console.warn("❌ Location error:", geoError.message);
      alert("⚠️ Location not available. Sending SOS without location.");
    }

    try {
      const response = await fetch("http://localhost:5000/api/auth/sos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: user.email,
          latitude,
          longitude,
        }),
      });

      const data = await response.json();

      setSosLoading(false);
      setShowSOSModal(false);

      if (!response.ok) {
        alert(data.msg || "Failed to send SOS");
        return;
      }

      alert(
        `✅ SOS Sent Successfully!\n\n` +
        `Guardian: ${data.guardian?.name}\n` +
        `📞 ${data.guardian?.phone}`
      );

    } catch (err) {
      console.error(err);
      setSosLoading(false);
      setShowSOSModal(false);
      alert("❌ Failed to send SOS");
    }
  };

  return (
    <div className="home-container">
      {/* NAVBAR */}
      <nav className="home-navbar">
        <div className="nav-left" onClick={(e) => e.stopPropagation()}>
          <div
            className="shield"
            onClick={(e) => {
              e.stopPropagation();
              if (user) {
                setShowSafetyMenu((p) => !p);
                setShowUserMenu(false);
              }
            }}
          >
            🛡
          </div>
          <span className="brand">SafeZone</span>
          <small className="tagline">AI Safety Prediction</small>

          {user && showSafetyMenu && (
            <div className="safety-dropdown">
              <div className="btnone">
                <button onClick={() => navigate("/")}>
                  <IoHomeOutline /> Dashboard
                </button>
                <button onClick={() => navigate("/saferoute")}>
                  <CiRoute /> Safe Route
                </button>
              </div>
              <div className="btn">
                <button onClick={() => navigate("/faq")}>
                  ❓ FAQ
                </button>
              </div>
            </div>
          )}
        </div>

        {}
        {user ? (
          <div className="user-section" onClick={(e) => e.stopPropagation()}>
            <div
              className="user-icon"
              onClick={(e) => {
                e.stopPropagation();
                setShowUserMenu((p) => !p);
                setShowSafetyMenu(false);
              }}
            >
              👤
            </div>

            {showUserMenu && (
              <div className="user-dropdown">
                <div className="user-info">
                  <p className="user-name">{user.name}</p>
                  <p className="user-email">{user.email}</p>
                </div>
                <Link to="/help" className="dropdown-link">
                  Help
                </Link>
                <button className="logout-btn" onClick={logout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/register">
            <button className="signup-btn">Sign Up</button>
          </Link>
        )}
      </nav>

      {}
      <div className="hero-section">
        <div className="ai-badge">✨ AI-Powered Safety Analysis</div>
        <h1>Know Before You Go</h1>
        <p className="hero-text">
          Get instant AI-powered safety predictions for any location.
          Make informed decisions about where you travel, live, or visit.
        </p>
        <div className="features">
          <div className="feature">🛡 Real-time Analysis</div>
          <div className="feature">📊 Safety Scores</div>
          <div className="feature">📍 Safe Alternatives</div>
        </div>
      </div>

      {showSOSModal && (
        <SOSModal
          onClose={() => setShowSOSModal(false)}
          onConfirm={handleSOSConfirm}
          loading={sosLoading}
        />
      )}

      {}
      {user && (
        <button className="sos-button" onClick={handleSOSClick}>
          🆘 SOS
        </button>
      )}
    </div>
  );
}

export default Home;