const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
  fileName: { type: String, required: true, trim: true, maxlength: 180 },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  data: { type: String, required: true, select: false },
  status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
  reviewNote: { type: String, default: "", maxlength: 500 },
  uploadedAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date, default: null },
});

const profileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  phone: { type: String, default: "", maxlength: 20 },
  dateOfBirth: { type: String, default: "" },
  address: { type: String, default: "", maxlength: 500 },
  city: { type: String, default: "", maxlength: 100 },
  state: { type: String, default: "", maxlength: 100 },
  postalCode: { type: String, default: "", maxlength: 12 },
  previousSchool: { type: String, default: "", maxlength: 180 },
  qualification: { type: String, default: "", maxlength: 120 },
  passingYear: { type: String, default: "", maxlength: 4 },
  documents: { type: [documentSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model("StudentProfile", profileSchema);
