import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  trainer: { type: String, required: true },
  tokenNumber: { type: String, required: true },
  timeSlot: { type: String, required: true },
  date: { type: Date, default: Date.now },
  status: { type: String, default: 'active' }
});

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
