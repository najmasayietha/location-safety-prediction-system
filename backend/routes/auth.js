const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const twilio = require("twilio");
require("dotenv").config();

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);




router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({
      message: "User registered successfully",
      user: { name: newUser.name, email: newUser.email },
    });

  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});




router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid Email or Password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid Email or Password" });
    }

    res.json({
      message: "Login successful",
      user: { name: user.name, email: user.email },
    });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});




router.post("/guardian", async (req, res) => {
  try {
    const { email, guardianName, guardianPhone, relation } = req.body;

    if (!email || !guardianName || !guardianPhone || !relation) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOneAndUpdate(
      { email },
      {
        guardian: {
          guardianName,
          guardianPhone,
          relation,
        },
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Guardian details saved successfully",
      guardian: user.guardian,
    });

  } catch (error) {
    console.error("Guardian Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});




router.post("/sos", async (req, res) => {
  try {
    const { email, latitude, longitude } = req.body;

    console.log("📩 SOS request received");
    console.log("📍 Location:", latitude, longitude);

    if (!email) {
      return res.status(400).json({ msg: "Email is required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    const guardian = user.guardian;

    if (!guardian || !guardian.guardianPhone) {
      return res.status(400).json({
        msg: "No guardian contact found. Please add guardian details first.",
      });
    }

    let phone = guardian.guardianPhone.toString().trim();

    if (!phone.startsWith("+")) {
      if (phone.startsWith("0")) phone = phone.substring(1);
      phone = `+91${phone}`;
    }

    console.log("📱 Sending to:", phone);

    let locationText = "Location not available";
    let googleMapsLink = "";

    if (latitude !== null && longitude !== null) {
      locationText = `${latitude}, ${longitude}`;
      googleMapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
    }

    const message =
      `🚨 *EMERGENCY SOS ALERT*\n\n` +
      `*${user.name}* needs immediate help!\n\n` +
      `👤 Name: ${user.name}\n` +
      `📧 Email: ${user.email}\n\n` +
      `📍 Location: ${locationText}\n` +
      (googleMapsLink ? `🗺️ Map: ${googleMapsLink}\n\n` : "\n") +
      `⚠️ Please contact immediately!\n\n` +
      `_SafeZone App_`;

    const twilioMessage = await twilioClient.messages.create({
      from: "whatsapp:+14155238886",
      to: `whatsapp:${phone}`,
      body: message,
    });

    console.log("✅ Message sent:", twilioMessage.sid);

    res.json({
      msg: "SOS sent successfully",
      guardian: {
        name: guardian.guardianName,
        phone,
        relation: guardian.relation,
      },
    });

  } catch (error) {
    console.error("❌ SOS Error:", error.message);
    res.status(500).json({ msg: "Failed to send SOS" });
  }
});


router.get("/profile/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });

  } catch (error) {
    console.error("Profile Error:", error);
    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;