**Location-Based Safety Prediction System**

A full-stack MERN + ML web application that classifies routes as Safe, Moderate, or Dangerous using real-time location data — with instant SOS alerts to guardians via WhatsApp.

🔗 https://location-safety-prediction-system.vercel.app  


📁 https://github.com/najmasayietha/location-safety-prediction-system

**About the Project**

Safety while travelling  — is a real concern. This app addresses it by predicting how safe a route or location is, based on historical incident data and user reports. Users can share their location, get a safety rating instantly, report unsafe situations in real time, and trigger an SOS alert that notifies registered guardians on WhatsApp.

**Features**

Route Safety Classification — Classifies any location as Safe, Moderate, or Dangerous using a trained ML model
ML Integration — Machine Learning model trained on real location-based incident datasets (Python / scikit-learn)
SOS Emergency Alert — Sends instant WhatsApp alerts to registered guardians with a single tap
Guardian Registration — Securely stores emergency contact details for each user
Incident Reporting — Users can report unsafe situations in real time, improving prediction accuracy over time
RESTful API — Clean backend API built with Node.js and Express.js
Responsive UI — Works seamlessly across mobile and desktop devices

**Project Structure**


location-safety-prediction-system/


├── frontend/              # React.js client


├── backend/               # Node.js + Express.js server & REST APIs


└── ml/                    # Python ML model for safety prediction

**How It Works**

User opens the app and shares their current location

The location data is sent to the backend via REST API

The backend queries the ML model (Python) which predicts the safety level

The result (Safe / Moderate / Dangerous) is displayed on the UI

If unsafe, the user can trigger an SOS alert — guardians receive an instant WhatsApp notification

**Screenshots**

_Home Page:_

<img width="1904" height="883" alt="Screenshot 2026-04-30 080625" src="https://github.com/user-attachments/assets/bca1bcc6-3454-4297-b78c-df3485b316db" />

_SafeRoute Page:_

<img width="1912" height="891" alt="Screenshot 2026-04-30 081812" src="https://github.com/user-attachments/assets/1ea7074e-150f-4c43-ab83-94c7c7f07be4" />

_SOSAlert Page:_

<img width="1905" height="896" alt="image" src="https://github.com/user-attachments/assets/db2f69fe-dde5-4843-8b88-ddb580697454" />


**Future Improvements**

Add heatmap visualization for high-risk zones

Integrate real-time crime/incident data from public APIs

Add user authentication (JWT)

**Author**

Najma Sayietha M

B.E. Computer Science and Engineering — University College of Engineering, Nagercoil

Email: najma24102003@gmail.com

LinkedIn: www.linkedin.com/in/najma-sayietha-m-4153582a1

GitHub: www.github.com/najmasayietha
