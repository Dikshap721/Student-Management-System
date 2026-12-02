
const User = require("../models/user");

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
  getUsers,
  updateUserRole,
};
