import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Components/Home"
import Register from "./Components/Register";
import Login from "./Components/Login";
import GuardianDetails from "./Components/GuardianDetails";
import SafeRoute from "./pages/SafeRoute"; 
import FAQ from "./Components/FAQ";



function App() {
  return (
  <BrowserRouter>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/register" element={<Register />} />
    <Route path="/login" element={<Login />} />
    <Route path="/guardian-details" element={<GuardianDetails />} />
    <Route path="/saferoute" element={<SafeRoute />} />
    <Route path="/FAQ" element={<FAQ />} />
  </Routes>
  </BrowserRouter>
  );
}

export default App;