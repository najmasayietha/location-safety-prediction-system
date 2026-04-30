import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./GuardianDetails.css";

const GuardianDetails = () => {
  const navigate = useNavigate();

  const [guardian, setGuardian] = useState({
    guardianName: "",
    relation: "",
    phone: ""
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setGuardian({
      ...guardian,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!guardian.guardianName || !guardian.relation || !guardian.phone) {
      setError("All fields are required!");
      return;
    }

    if (guardian.phone.length !== 10) {
      setError("Phone number must be 10 digits");
      return;
    }

    const user = JSON.parse(localStorage.getItem("user"));

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/guardian",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: user.email,
            guardianName: guardian.guardianName,
            guardianPhone: guardian.phone,
            relation: guardian.relation
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Something went wrong");
        return;
      }

      alert("Registration Completed Successfully!");
      navigate("/");

    } catch (error) {
      setError("Server error. Please try again.");
    }
  };

  return (
    <div className="guardian-bg">
      <div className="grid-lines"></div>

      <div className="guardian-card">
        <div className="logo">🛡</div>

        <h2>Guardian Details</h2>
        <p className="subtitle">
          Please add emergency contact information
        </p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Guardian Name</label>
            <input
              type="text"
              name="guardianName"
              placeholder="Enter guardian name"
              value={guardian.guardianName}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Relation</label>
            <select
              name="relation"
              value={guardian.relation}
              onChange={handleChange}
            >
              <option value="">Select Relation</option>
              <option value="Father">Father</option>
              <option value="Mother">Mother</option>
              <option value="Brother">Brother</option>
              <option value="Sister">Sister</option>
              <option value="Friend">Friend</option>
              <option value="Spouse">Spouse</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="input-group">
            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              placeholder="Enter phone number"
              value={guardian.phone}
              onChange={handleChange}
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button type="submit">
            Complete Registration
          </button>
        </form>
      </div>
    </div>
  );
};

export default GuardianDetails;