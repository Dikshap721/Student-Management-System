

const validateStudent = (req, res, next) => {
  const { name, course } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof course !== "string" ||
    !name.trim() ||
    typeof course !== "string" ||
    !course.trim()
  ) {
    return res.status(400).json({
      message: "Name and course are required",
    });
  }

  next();
};

module.exports = validateStudent;