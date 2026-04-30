from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
from math import radians, cos, sin, sqrt, atan2
import os

app = Flask(__name__)
CORS(app)

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")
CSV_PATH   = os.path.join(BASE_DIR, "Dataset.csv")

print("[AI] Loading model...")
model = joblib.load(MODEL_PATH)
print("[AI] Model loaded ✓")

print("[AI] Loading crime dataset...")
crime_df = pd.read_csv(CSV_PATH)
crime_df.columns = crime_df.columns.str.strip()
print(f"[AI] Dataset loaded ✓  ({len(crime_df)} rows)")

def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a    = sin(dlat/2)**2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2)**2
    c    = 2 * atan2(sqrt(a), sqrt(1 - a))
    return R * c

@app.route("/score-route", methods=["POST"])
def score_route():
    try:
        data         = request.get_json(force=True)
        route_coords = data.get("coordinates", [])

        if not route_coords:
            return jsonify({"error": "No coordinates provided"}), 400

        total_risk = 0
        details    = []

        for coord in route_coords:
            lon, lat = coord[0], coord[1]

            # Find nearest crime district using Haversine
            crime_df["distance"] = crime_df.apply(
                lambda row: haversine(lat, lon, row["Latitude"], row["Longitude"]),
                axis=1
            )
            nearest = crime_df.loc[crime_df["distance"].idxmin()]

            # Run ML model
            features   = np.array([[
                nearest["Latitude"],
                nearest["Longitude"],
                nearest["TOTAL IPC CRIMES"]
            ]])
            prediction = model.predict(features)[0]

            if prediction == "Unsafe":
                total_risk += 3
            elif prediction == "Moderate":
                total_risk += 2
            else:
                total_risk += 1

            details.append({
                "lat":        lat,
                "lon":        lon,
                "prediction": prediction,
                "district":   str(nearest.get("District", "")),
                "state":      str(nearest.get("STATE/UT", "")),
            })

        return jsonify({
            "route_risk_score": total_risk,
            "points_checked":   len(route_coords),
            "details":          details,
        })

    except Exception as e:
        print(f"[ERROR] /score-route → {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":  "ok",
        "model":   "Random Forest",
        "dataset": len(crime_df),
    })


if __name__ == "__main__":
    print("[AI] Starting Flask on http://localhost:6000")
    app.run(port=6000, debug=False)