const mongoose = require("mongoose");
const Student = require("../models/Student");
const User = require("../models/user");

//const StudentCounter = require("../models/StudentCounter");

// Get students for the logged-in user only
const getStudents = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const course = String(req.query.course || "").trim();

    // Filter by the logged-in user's ID so each user sees only their own students
    //const filter = { userId: req.user.id };
    const filter =
      req.user.role === "admin"
        ? {}
        : req.user.role === "student"
          ? { studentUserId: req.user.id }
          : { userId: req.user.id };

    if (search) {
      filter.name = {
        $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (course && course !== "All") {
      filter.course = {
        $regex: `^${course.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      };
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });

    res.status(200).json(students);
  } catch (error) {
    next(error);
  }
};



const getStudentId = (id) => {
  if (/^\d+$/.test(id)) {
    const numericId = Number(id);
    return Number.isSafeInteger(numericId) && numericId > 0
      ? numericId
      : null;
  }

  if (/^[a-fA-F0-9]{24}$/.test(id)) {
    return new mongoose.Types.ObjectId(id);
  }

  return null;
};




const createStudent = async (req, res, next) => {
  try {
    const { name, course, studentUserId } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof course !== "string" ||
      !course.trim()
    ) {
      return res.status(400).json({
        message: "Name and course are required",
      });
    }

    let linkedStudentId = null;
    if (studentUserId) {
      const linkedUser = await User.findOne({ _id: studentUserId, role: "student" }).select("_id");
      if (!linkedUser) return res.status(400).json({ message: "Selected student account was not found." });
      linkedStudentId = linkedUser._id;
    }

    const newStudent = await Student.create({
      name: name.trim(),
      course: course.trim(),
      userId: req.user.id,
      studentUserId: linkedStudentId,
    });

    return res.status(201).json(newStudent);
  } catch (error) {
    next(error);
  }
};





// const createStudent = async (req, res, next) => {
//   try {
//     const { name, course, studentUserId } = req.body;

//     if (
//       typeof name !== "string" ||
//       !name.trim() ||
//       typeof course !== "string" ||
//       !course.trim()
//     ) {
//       return res.status(400).json({
//         message: "Name and course are required",
//       });
//     }

//     // Verify that the active Student model uses numeric IDs
//     const idType = Student.schema.path("_id")?.instance;
//     console.log("ACTIVE STUDENT _ID TYPE:", idType);

//     if (idType !== "Number") {
//       return res.status(500).json({
//         message:
//           "Student model is not using numeric _id. Check model imports and restart backend.",
//       });
//     }

//     // Initialize the global counter from existing numeric IDs.
//     // Your earlier migration created numeric IDs 1 through 20.
//     let counter = await StudentCounter.findById("studentId");

//     if (!counter) {
//       const highestStudent = await Student.findOne({
//         _id: { $type: "number" },
//       })
//         .sort({ _id: -1 })
//         .select("_id")
//         .lean();

//       const initialSequence = highestStudent
//         ? highestStudent._id
//         : 0;

//       try {
//         counter = await StudentCounter.create({
//           _id: "studentId",
//           sequence: initialSequence,
//         });
//       } catch (error) {
//         // Another request may have initialized the counter first.
//         if (error.code !== 11000) {
//           throw error;
//         }

//         counter = await StudentCounter.findById("studentId");
//       }
//     }

//     // Atomically allocate the next numeric ID
//     counter = await StudentCounter.findOneAndUpdate(
//       { _id: "studentId" },
//       { $inc: { sequence: 1 } },
//       { returnDocument: "after" }
//     );

//     const newStudent = await Student.create({
//       _id: counter.sequence,
//       name: name.trim(),
//       course: course.trim(),
//       userId: req.user.id,
//     });

//     console.log("CREATED STUDENT:", newStudent.toObject());

//     return res.status(201).json(newStudent);
//   } catch (error) {
//     next(error);
//   }
// };




// // Add a student with an automatic numeric ID
// const createStudent = async (req, res, next) => {
//   try {
//     const { name, course } = req.body;

//     if (
//       typeof name !== "string" ||
//       !name.trim() ||
//       typeof course !== "string" ||
//       !course.trim()
//     ) {
//       return res.status(400).json({
//         message: "Name and course are required",
//       });
//     }
//     console.log("CREATE STUDENT FUNCTION HIT");

//     const userId = req.user.id;

//     // Atomically increment this user's counter
//     const counter = await StudentCounter.findOneAndUpdate(
//       { userId },
//       { $inc: { sequence: 1 } },
//       {
//         new: true,
//         upsert: true,
//         setDefaultsOnInsert: true,
//       }
//     );
//     console.log("COUNTER RESULT:", counter);

//     const newStudent = await Student.create({
//       name: name.trim(),
//       course: course.trim(),
//       userId,

//     });
//     console.log("CREATED STUDENT:", newStudent.toObject());

//     res.status(201).json(newStudent);
//   } catch (error) {
//     next(error);
//   }
// };


// // Add a student (tied to the logged-in user)
// const createStudent = async (req, res, next) => {
//   try {
//     const { name, course } = req.body;

//     const newStudent = await Student.create({
//       name: name.trim(),
//       course: course.trim(),
//       userId: req.user.id,
//     });

//     res.status(201).json(newStudent);
//   } catch (error) {
//     next(error);
//   }
// };


const updateStudent = async (req, res, next) => {
  try {
    //const id = Number(req.params.id);
    const id = getStudentId(req.params.id);
    const { name, course, studentUserId } = req.body;

    // if (!Number.isSafeInteger(id) || id <= 0) {
    //   return res.status(400).json({
    //     message: "Invalid student ID",
    //   });
    // }

    if (id === null) {
      return res.status(400).json({
        message: "Invalid student ID",
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof course !== "string" ||
      !course.trim()
    ) {
      return res.status(400).json({
        message: "Name and course are required",
      });
    }

    const studentFilter =
      req.user.role === "admin"
        ? { _id: id }
        : { _id: id, userId: req.user.id };

    let linkedStudentId = null;
    if (studentUserId) {
      const linkedUser = await User.findOne({ _id: studentUserId, role: "student" }).select("_id");
      if (!linkedUser) return res.status(400).json({ message: "Selected student account was not found." });
      linkedStudentId = linkedUser._id;
    }

    const updatedStudent = await Student.findOneAndUpdate(
      studentFilter,
      {
        name: name.trim(),
        course: course.trim(),
        studentUserId: linkedStudentId,
      },
      { new: true, runValidators: true }
    );

    // const updatedStudent = await Student.findOneAndUpdate(
    //   { _id: id, userId: req.user.id },
    //   {
    //     name: name.trim(),
    //     course: course.trim(),
    //   },
    //   { new: true, runValidators: true }
    // );

    if (!updatedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    next(error);
  }
};


// // Update a student (only if it belongs to the logged-in user)
// const updateStudent = async (req, res, next) => {  //#################################
//   try {
//     const { id } = req.params;
//     const { name, course } = req.body;

//     if (!mongoose.isValidObjectId(id)) {
//       return res.status(400).json({ message: "Invalid student ID" });
//     }

//     const updatedStudent = await Student.findOneAndUpdate(
//       { _id: id, userId: req.user.id },
//       { name: name.trim(), course: course.trim() },
//       { new: true, runValidators: true }
//     );

//     if (!updatedStudent) {
//       return res.status(404).json({ message: "Student not found" });
//     }

//     res.status(200).json(updatedStudent);
//   } catch (error) {
//     next(error);
//   }
// };


const deleteStudent = async (req, res, next) => {
  try {
    //const id = Number(req.params.id);
    const id = getStudentId(req.params.id);

    if (id === null) {
      return res.status(400).json({
        message: "Invalid student ID",
      });
    }

    // if (!Number.isSafeInteger(id) || id <= 0) {
    //   return res.status(400).json({
    //     message: "Invalid student ID",
    //   });
    // }

    // const deletedStudent = await Student.findOneAndDelete({
    //   _id: id,
    //   userId: req.user.id,
    // });

    const studentFilter =
      req.user.role === "admin"
        ? { _id: id }
        : { _id: id, userId: req.user.id };

    const deletedStudent = await Student.findOneAndDelete(studentFilter);

    if (!deletedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      message: "Student deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};


// // Delete a student (only if it belongs to the logged-in user)  ########################
// const deleteStudent = async (req, res, next) => {
//   try {
//     const { id } = req.params;

//     if (!mongoose.isValidObjectId(id)) {
//       return res.status(400).json({ message: "Invalid student ID" });
//     }

//     const deletedStudent = await Student.findOneAndDelete({
//       _id: id,
//       userId: req.user.id,
//     });

//     if (!deletedStudent) {
//       return res.status(404).json({ message: "Student not found" });
//     }

//     res.status(200).json({ message: "Student deleted successfully" });
//   } catch (error) {
//     next(error);
//   }
// };

// Export all four functions
module.exports = {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};