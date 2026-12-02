
// require("dotenv").config();

// const mongoose = require("mongoose");
// const Student = require("../models/student");
// const StudentCounter = require("../models/StudentCounter");

// async function migrateStudentIds() {
//   try {
//     await mongoose.connect(
//       process.env.MONGO_URI ||
//       "mongodb://127.0.0.1:27017/studentDB"
//     );

//     console.log("MongoDB connected for migration.");

//     // Read all students in a stable order.
//     const students = await Student.find({}).sort({
//       userId: 1,
//       createdAt: 1,
//       _id: 1,
//     });

//     const studentsByUser = new Map();

//     for (const student of students) {
//       const userKey = String(student.userId);

//       if (!studentsByUser.has(userKey)) {
//         studentsByUser.set(userKey, []);
//       }

//       studentsByUser.get(userKey).push(student);
//     }

//     for (const [userKey, userStudents] of studentsByUser) {
//       const usedIds = new Set();

//       // Preserve existing valid numeric IDs.
//       for (const student of userStudents) {
//         if (
//           Number.isInteger(student.studentId) &&
//           student.studentId > 0
//         ) {
//           if (usedIds.has(student.studentId)) {
//             throw new Error(
//               `Duplicate studentId ${student.studentId} for user ${userKey}.`
//             );
//           }

//           usedIds.add(student.studentId);
//         }
//       }

//       // Fill missing IDs with the smallest available positive numbers.
//       let candidate = 1;

//       for (const student of userStudents) {
//         if (
//           Number.isInteger(student.studentId) &&
//           student.studentId > 0
//         ) {
//           continue;
//         }

//         while (usedIds.has(candidate)) {
//           candidate++;
//         }

//         await Student.updateOne(
//           {
//             _id: student._id,
//             studentId: { $exists: false },
//           },
//           {
//             $set: { studentId: candidate },
//           }
//         );

//         const updated = await Student.findById(student._id).select(
//           "studentId"
//         );

//         if (updated?.studentId !== candidate) {
//           throw new Error(
//             `Could not assign studentId to student ${student._id}.`
//           );
//         }

//         usedIds.add(candidate);
//         candidate++;
//       }

//       const maxId = usedIds.size
//         ? Math.max(...usedIds)
//         : 0;

//       // Never move an existing counter backwards.
//       await StudentCounter.updateOne(
//         { userId: userStudents[0].userId },
//         { $max: { sequence: maxId } },
//         { upsert: true }
//       );

//       console.log(
//         `User ${userKey}: migration complete; counter at least ${maxId}.`
//       );
//     }

//     console.log("Student ID migration completed successfully.");
//   } catch (error) {
//     console.error("Migration failed:", error);
//     process.exitCode = 1;
//   } finally {
//     await mongoose.disconnect();
//   }
// }

// migrateStudentIds();############################



const mongoose = require("mongoose");
require("dotenv").config();

const BACKUP_NAME = "students_backup_before_numeric_id";

async function migrateStudents() {
  await mongoose.connect(
    process.env.MONGO_URI ||
      "mongodb://127.0.0.1:27017/studentDB"
  );

  const db = mongoose.connection.db;
  const oldCollection = db.collection("students");
  const counters = db.collection("studentcounters");

  let backupCreated = false;
  let migrationStarted = false;

  try {
    // Safety checks: stop if the original collection is missing
    // or a backup with this name already exists.
    const collections = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const names = collections.map((item) => item.name);

    if (!names.includes("students")) {
      throw new Error("students collection nahi mili. Migration stopped.");
    }

    if (names.includes(BACKUP_NAME)) {
      throw new Error(
        `Backup collection "${BACKUP_NAME}" pehle se maujood hai. Kuch change nahi kiya.`
      );
    }

    if (await counters.findOne({ _id: "studentId" })) {
      throw new Error(
        'Global counter "_id: studentId" pehle se hai. Pehle check karna hoga.'
      );
    }

    // Read original records directly, without Mongoose schema casting.
    const originalDocs = await oldCollection
      .find({})
      .sort({ createdAt: 1, _id: 1 })
      .toArray();

    if (originalDocs.length === 0) {
      throw new Error("Students collection empty hai. Migration stopped.");
    }

    // Check that all records have the fields we need to preserve.
    for (const doc of originalDocs) {
      if (
        typeof doc.name !== "string" ||
        !doc.name.trim() ||
        typeof doc.course !== "string" ||
        !doc.course.trim()
      ) {
        throw new Error(
          `Invalid name/course found in old record ${String(doc._id)}. Migration stopped.`
        );
      }
    }

    // Assign globally unique numeric _id values: 1, 2, 3...
    const migratedDocs = originalDocs.map((doc, index) => {
      const { _id, ...rest } = doc;

      return {
        ...rest,
        _id: index + 1,
      };
    });

    console.log("Original student count:", originalDocs.length);
    console.log(
      "Records without userId:",
      originalDocs.filter((doc) => !doc.userId).length
    );

    // Keep the entire original collection as a backup.
    await oldCollection.rename(BACKUP_NAME);
    backupCreated = true;

    migrationStarted = true;

    // Create the new collection with numeric _id values.
    await db.collection("students").insertMany(migratedDocs);

    // Set the global counter to the last assigned numeric ID.
    await counters.insertOne({
      _id: "studentId",
      sequence: migratedDocs.length,
    });

    const newCount = await db.collection("students").countDocuments();

    if (newCount !== originalDocs.length) {
      throw new Error("Record count mismatch after migration.");
    }

    const numericIds = await db
      .collection("students")
      .find({}, { projection: { _id: 1 } })
      .toArray();

    if (
      numericIds.some(
        (doc) => !Number.isSafeInteger(doc._id) || doc._id <= 0
      )
    ) {
      throw new Error("Numeric _id validation failed.");
    }

    console.log("Migration successful!");
    console.log("Migrated records:", newCount);
    console.log("Numeric _id range: 1 to", newCount);
    console.log("Backup collection:", BACKUP_NAME);
    console.log("Old userId values and other fields were preserved.");
  } catch (error) {
    console.error("Migration error:", error.message);

    // Attempt to restore the original collection if migration fails.
    if (backupCreated && migrationStarted) {
      try {
        const currentCollections = await db
          .listCollections({}, { nameOnly: true })
          .toArray();

        if (currentCollections.some((item) => item.name === "students")) {
          await db.collection("students").drop();
        }

        await db
          .collection(BACKUP_NAME)
          .rename("students");

        console.error("Original students collection restored.");
      } catch (restoreError) {
        console.error(
          "Automatic restore failed. Original backup is at:",
          BACKUP_NAME
        );
        console.error(restoreError.message);
      }
    }

    throw error;
  } finally {
    await mongoose.disconnect();
  }
}

migrateStudents().catch(() => {
  process.exitCode = 1;
});

