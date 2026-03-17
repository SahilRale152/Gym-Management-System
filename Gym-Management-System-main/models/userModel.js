import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String },
  profilePic: { type: String, default: 'default-avatar.png' },
  joinDate: { type: Date, default: Date.now },
  membershipPlan: { type: String, default: 'basic' },
  membershipStatus: { type: String, default: 'active' },
  bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }],
  payments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }]
});

const User = mongoose.model("User", userSchema);
export default User;