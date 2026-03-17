import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  plan: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  cardNumber: { type: String, required: true },
  expiry: { type: String, required: true },
  cvv: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
