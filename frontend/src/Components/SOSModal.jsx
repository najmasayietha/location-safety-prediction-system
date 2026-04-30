import React, { useState } from "react";
import "./SOSModal.css";

export default function SOSModal({ onClose, onConfirm, loading }) {
  return (
    <div className="sos-overlay">
      <div className="sos-modal">

        {}
        <div className="sos-icon">🚨</div>

        <h2 className="sos-title">Emergency SOS</h2>
        <p className="sos-subtitle">Are you in danger right now?</p>
        <p className="sos-desc">
          This will send a WhatsApp alert with your live location to
          all your emergency contacts.
        </p>

        <div className="sos-buttons">
          <button
            className="sos-send-btn"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Alert"}
          </button>
          <button
            className="sos-cancel-btn"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
}