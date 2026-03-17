import express from "express";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Payment from "./models/paymentModel.js";
import Booking from "./models/bookingModel.js";
import User from "./models/userModel.js";
import cors from "cors";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));


app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'self' http://localhost:5000; connect-src 'self' http://localhost:5000; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net;");
  next();
});
app.use(express.json());
app.use(bodyParser.json());
app.use(express.static(__dirname));
app.use('/assets', express.static(path.join(__dirname, 'assets')));


mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/gym_management")
  .then(() => console.log("✅ MongoDB Connected Successfully!"))
  .catch((err) => console.log("❌ MongoDB Connection Failed:", err));


app.post("/api/payment", async (req, res) => {
  try {
    const { plan, name, email, cardNumber, expiry, cvv } = req.body;
    
    if (!plan || !name || !email || !cardNumber || !expiry || !cvv) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const newPayment = new Payment({
      plan,
      name,
      email,
      cardNumber,
      expiry,
      cvv
    });

    await newPayment.save();
    res.status(201).json({ 
      success: true,
      message: "✅ Payment recorded successfully!",
      data: newPayment
    });
  } catch (error) {
    console.error("Payment Error:", error);
    res.status(500).json({ message: "❌ Error saving payment details" });
  }
});


app.post("/api/booking", async (req, res) => {
  try {
    const { trainer, tokenNumber, timeSlot } = req.body;

    if (!trainer || !tokenNumber || !timeSlot) {
      return res.status(400).json({ message: "All fields are required!" });
    }

    const booking = new Booking({
      trainer,
      tokenNumber, 
      timeSlot,
      date: new Date()
    });

    await booking.save();
    res.status(201).json({
      success: true, 
      message: "✅ Booking Confirmed Successfully!",
      data: booking
    });
  } catch (error) {
    console.error("Booking Error:", error);
    res.status(500).json({ message: "⚠️ Server error while booking session" });
  }
});


app.post("/api/users/signup", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

   
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

   
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

  
    const user = new User({
      name,
      email,
      phone,
      password: password  
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: "✅ Registration successful!"
    });
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({ message: "Server error during registration" });
  }
});

app.post("/api/users/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

   
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

 
    if (password !== user.password) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

  
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

  
    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        membershipPlan: user.membershipPlan,
        membershipStatus: user.membershipStatus,
        profilePic: user.profilePic
      }
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Server error during login" });
  }
});

// Protected route NODE.JS
async function authMiddleware(req, res, next) {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: "No token, authorization denied" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId)
      .select('-password')
      .populate('bookings')
      .populate('payments');

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: "Token is not valid" });
  }
}

app.get("/api/users/profile", authMiddleware, async (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// Update user profile INDEX PAGE
app.put("/api/users/profile", authMiddleware, async (req, res) => {
  try {
    const { name, phone, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone) user.phone = phone;

    if (currentPassword && newPassword) {
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        membershipPlan: user.membershipPlan
      }
    });
  } catch (error) {
    console.error("Profile Update Error:", error);
    res.status(500).json({ message: "Error updating profile" });
  }
});

// Start Server IN WEB INDEX PAGE
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

// hello i am sahil