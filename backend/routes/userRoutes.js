
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
  getUsers,
  updateUserRole,
} = require("../controllers/userController");

// Login + Admin role required
router.use(protect, authorize("admin"));

router.get("/", getUsers);
router.patch("/:id/role", updateUserRole);

module.exports = router;
