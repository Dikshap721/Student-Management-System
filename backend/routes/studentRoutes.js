
const express = require("express");
const router = express.Router();
//const { protect } = require("../middleware/authMiddleware");
const { protect, authorize } = require("../middleware/authMiddleware");

const {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");

const validateStudent = require("../middleware/validateStudent");

// Login required for all student operations
router.use(protect);

// Admin and Teacher can view/add students
router.get("/", authorize("admin", "teacher", "student"), getStudents);

router.post(
  "/",
  authorize("admin", "teacher"),
  validateStudent,
  createStudent
);

// Only Admin and Teacher can edit/delete
router.put(
  "/:id",
  authorize("admin", "teacher"),
  validateStudent,
  updateStudent
);

router.delete(
  "/:id",
  authorize("admin", "teacher"),
  deleteStudent
);


// Login required for all student operations
// router.use(protect);

// router.get("/", getStudents);
// router.post("/", validateStudent, createStudent);
// router.put("/:id", validateStudent, updateStudent);
// router.delete("/:id", deleteStudent);

module.exports = router;
