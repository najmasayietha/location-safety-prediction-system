import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os

BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
CSV_PATH   = os.path.join(BASE_DIR, "Dataset.csv")
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

print("Loading dataset...")
df = pd.read_csv(CSV_PATH)
df.columns = df.columns.str.strip()
print(f"Dataset loaded — {len(df)} rows")

LAT_COL   = "Latitude"
LON_COL   = "Longitude"
CRIME_COL = "TOTAL IPC CRIMES"

df = df[[LAT_COL, LON_COL, CRIME_COL]].dropna()
print(f"After cleaning — {len(df)} rows")

def label_crime(count):
    if count < 3000:
        return "Safe"
    elif count < 5000:
        return "Moderate"
    else:
        return "Unsafe"

df["Safety_Level"] = df[CRIME_COL].apply(label_crime)

print("\nLabel Distribution:")
print(df["Safety_Level"].value_counts())

X = df[[LAT_COL, LON_COL, CRIME_COL]]
y = df["Safety_Level"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)
print(f"\nTraining samples : {len(X_train)}")
print(f"Testing samples  : {len(X_test)}")

print("\nTraining model...")
model = RandomForestClassifier(n_estimators=200, random_state=42)
model.fit(X_train, y_train)

y_pred   = model.predict(X_test)
accuracy = accuracy_score(y_test, y_pred)

print(f"\nModel Accuracy : {accuracy * 100:.2f}%")
print("\nDetailed Report:")
print(classification_report(y_test, y_pred))

joblib.dump(model, MODEL_PATH)
print(f"\nModel saved to {MODEL_PATH}")
print("Training complete")