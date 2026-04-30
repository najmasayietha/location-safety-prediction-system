import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";

const Register = () => {
  const navigate = useNavigate();
  const [data, setData]       = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setData({ ...data, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (data.password !== data.confirmPassword) { setError("Passwords do not match!"); return; }
    setLoading(true); setError("");
    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.name, email: data.email, password: data.password }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.message || "Registration failed"); setLoading(false); return; }
      localStorage.setItem("user", JSON.stringify({ name: data.name, email: data.email }));
      setLoading(false);
      navigate("/guardian-details");
    } catch {
      setError("Server error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="register-bg">
      <div className="grid-lines"></div>

      <div className="register-card">
        <div className="logo">🛡</div>
        <h2>Create Account</h2>
        <p className="subtitle">Join SafeZone today</p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Full Name</label>
            <input name="name" placeholder="Enter your full name"
              value={data.name} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>Email</label>
            <input name="email" type="email" placeholder="Enter your email"
              value={data.email} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input name="password" type="password" placeholder="Min 6 characters"
              value={data.password} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>Confirm Password</label>
            <input name="confirmPassword" type="password" placeholder="Re-enter password"
              value={data.confirmPassword} onChange={handleChange} required />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p>Already have an account? <Link to="/login">Sign In</Link></p>
      </div>
    </div>
  );
};

export default Register;
