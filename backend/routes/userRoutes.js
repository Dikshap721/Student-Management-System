const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getStudentAccounts,
  createStudentAccount,
  getUsers,
  updateUserRole,
} = require("../controllers/userController");

// Admin and Teacher can select a student login account when creating/linking a record.
router.get("/students", protect, authorize("admin", "teacher"), getStudentAccounts);
router.post("/students", protect, authorize("admin", "teacher"), createStudentAccount);

// Existing user-management routes remain Admin-only.
router.use(protect, authorize("admin"));
router.get("/", getUsers);
router.patch("/:id/role", updateUserRole);

module.exports = router;
