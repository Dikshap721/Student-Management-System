const mongoose = require("mongoose");
const StudentProfile = require("../models/StudentProfile");
const User = require("../models/user");

const PROFILE_FIELDS = ["phone", "dateOfBirth", "address", "city", "state", "postalCode", "previousSchool", "qualification", "passingYear"];
const safeProfile = (profile) => ({
  _id: profile._id,
  userId: profile.userId,
  phone: profile.phone,
  dateOfBirth: profile.dateOfBirth,
  address: profile.address,
  city: profile.city,
  state: profile.state,
  postalCode: profile.postalCode,
  previousSchool: profile.previousSchool,
  qualification: profile.qualification,
  passingYear: profile.passingYear,
  documents: (profile.documents || []).map((doc) => ({
    _id: doc._id, fileName: doc.fileName, mimeType: doc.mimeType, size: doc.size,
    status: doc.status, reviewNote: doc.reviewNote, uploadedAt: doc.uploadedAt, reviewedAt: doc.reviewedAt,
  })),
  updatedAt: profile.updatedAt,
});

exports.getMyProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ userId: req.user.id });
    if (!profile) profile = await StudentProfile.create({ userId: req.user.id });
    res.json({ profile: safeProfile(profile) });
  } catch (err) { next(err); }
};

exports.updateMyProfile = async (req, res, next) => {
  try {
    const update = {};
    for (const field of PROFILE_FIELDS) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string") return res.status(400).json({ message: `Invalid ${field}` });
        update[field] = req.body[field].trim();
      }
    }
    const profile = await StudentProfile.findOneAndUpdate(
      { userId: req.user.id }, { $set: update, $setOnInsert: { userId: req.user.id } },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ message: "Profile saved", profile: safeProfile(profile) });
  } catch (err) { next(err); }
};

exports.uploadMyDocument = async (req, res, next) => {
  try {
    const { fileName, mimeType, data } = req.body;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (typeof fileName !== "string" || !fileName.trim() || fileName.length > 180 ||
        !allowed.includes(mimeType) || typeof data !== "string" || !data.startsWith("data:")) {
      return res.status(400).json({ message: "Upload a PDF, JPG, PNG or WEBP document." });
    }
    const match = data.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match || match[1] !== mimeType) return res.status(400).json({ message: "Invalid document data." });
    const buffer = Buffer.from(match[2], "base64");
    if (!buffer.length || buffer.length > 3 * 1024 * 1024) return res.status(400).json({ message: "Each document must be smaller than 3 MB." });
    let profile = await StudentProfile.findOne({ userId: req.user.id });
    if (!profile) profile = await StudentProfile.create({ userId: req.user.id });
    if (profile.documents.length >= 5) return res.status(400).json({ message: "You can upload up to 5 documents." });
    const currentTotal = profile.documents.reduce((sum, item) => sum + (item.size || 0), 0);
    if (currentTotal + buffer.length > 10 * 1024 * 1024) return res.status(400).json({ message: "Your total uploaded documents cannot exceed 10 MB." });
    profile.documents.push({ fileName: fileName.trim(), mimeType, size: buffer.length, data, status: "Pending" });
    await profile.save();
    res.status(201).json({ message: "Document uploaded for verification", profile: safeProfile(profile) });
  } catch (err) { next(err); }
};

exports.getReviewQueue = async (_req, res, next) => {
  try {
    const profiles = await StudentProfile.find({}).populate("userId", "name email").sort({ updatedAt: -1 });
    const result = profiles.map((p) => ({
      user: p.userId ? { _id: p.userId._id, name: p.userId.name, email: p.userId.email } : null,
      profile: { phone: p.phone, dateOfBirth: p.dateOfBirth, address: p.address, city: p.city, state: p.state, postalCode: p.postalCode, previousSchool: p.previousSchool, qualification: p.qualification, passingYear: p.passingYear },
      documents: p.documents.map((d) => ({ _id: d._id, fileName: d.fileName, mimeType: d.mimeType, size: d.size, status: d.status, reviewNote: d.reviewNote, uploadedAt: d.uploadedAt, profileUserId: p.userId?._id })),
    }));
    res.json(result);
  } catch (err) { next(err); }
};

exports.reviewDocument = async (req, res, next) => {
  try {
    const { userId, documentId } = req.params;
    if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(documentId)) return res.status(400).json({ message: "Invalid document reference." });
    const { status, reviewNote = "" } = req.body;
    if (!["Approved", "Rejected"].includes(status) || typeof reviewNote !== "string") return res.status(400).json({ message: "Choose Approved or Rejected and provide a valid note." });
    const profile = await StudentProfile.findOne({ userId });
    if (!profile) return res.status(404).json({ message: "Student profile not found." });
    const doc = profile.documents.id(documentId);
    if (!doc) return res.status(404).json({ message: "Document not found." });
    doc.status = status;
    doc.reviewNote = reviewNote.trim().slice(0, 500);
    doc.reviewedAt = new Date();
    await profile.save();
    res.json({ message: `Document ${status.toLowerCase()}.` });
  } catch (err) { next(err); }
};

exports.getDocumentFile = async (req, res, next) => {
  try {
    const { userId, documentId } = req.params;
    if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(documentId)) return res.status(400).json({ message: "Invalid document reference." });
    const isStaff = ["admin", "teacher"].includes(req.user.role);
    if (!isStaff && String(req.user.id) !== String(userId)) return res.status(403).json({ message: "You cannot access this document." });
    const profile = await StudentProfile.findOne({ userId }).select("+documents.data");
    const doc = profile?.documents.id(documentId);
    if (!doc) return res.status(404).json({ message: "Document not found." });
    const match = doc.data.match(/^data:[^;]+;base64,(.+)$/);
    if (!match) return res.status(404).json({ message: "Document file is unavailable." });
    const buffer = Buffer.from(match[1], "base64");
    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`);
    res.send(buffer);
  } catch (err) { next(err); }
};
