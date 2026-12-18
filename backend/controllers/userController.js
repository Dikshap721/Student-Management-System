const bcrypt = require("bcryptjs");

const User = require("../models/user");

const getStudentAccounts = async (req, res, next) => {
  try {
    const students = await User.find({ role: "student" })
      .select("_id name email")
      .sort({ name: 1 })
      .lean();
    return res.status(200).json(students);
  } catch (error) {
    next(error);
  }
};


const createStudentAccount = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Name, valid email and password (8-128 characters) are required." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail }).select("_id");
    if (existing) return res.status(409).json({ message: "This email is already registered." });
    const hashedPassword = await bcrypt.hash(password, 12);
    const student = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword, role: "student" });
    return res.status(201).json({ message: "Student login account created.", user: { _id: student._id, name: student.name, email: student.email, role: student.role } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "This email is already registered." });
    next(error);
  }
};

// Get all users (Admin only; route par authorize middleware lagana hai)
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({})
      .select("_id name email role createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

// Update a user's role (Admin only; route par authorize middleware lagana hai)
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowedRoles = ["admin", "teacher", "student"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Admin ko apne aap ko demote karne se roko.
    if (
      targetUser._id.toString() === req.user.id &&
      role !== "admin"
    ) {
      return res.status(400).json({
        message: "You cannot change your own admin role",
      });
    }

    targetUser.role = role;
    await targetUser.save();

    return res.status(200).json({
      message: "User role updated successfully",
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStudentAccounts,
  createStudentAccount,
  getUsers,
  updateUserRole,
};
