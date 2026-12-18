const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/studentProfileController");

router.use(protect);
router.get("/me", authorize("student"), controller.getMyProfile);
router.patch("/me", authorize("student"), controller.updateMyProfile);
router.post("/me/documents", authorize("student"), controller.uploadMyDocument);
router.get("/review-queue", authorize("admin", "teacher"), controller.getReviewQueue);
router.patch("/:userId/documents/:documentId/review", authorize("admin", "teacher"), controller.reviewDocument);
router.get("/:userId/documents/:documentId/file", controller.getDocumentFile);

module.exports = router;
