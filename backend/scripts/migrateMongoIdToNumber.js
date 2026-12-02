
const mongoose = require("mongoose");
require("dotenv").config();

const BACKUP_NAME = "students_backup_before_numeric_id";

async function migrateStudents() {
  await mongoose.connect(
    process.env.MONGO_URI ||
      "mongodb://127.0.0.1:27017/studentDB"
  );

  const db = mongoose.connection.db;
  const students = db.collection("students");
  const counters = db.collection("studentcounters");

  let backupCreated = false;

  try {
    const collections = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const names = collections.map((c) => c.name);

    if (!names.includes("students")) {
      throw new Error("students collection nahi mili.");
    }

    if (names.includes(BACKUP_NAME)) {
      throw new Error("Backup collection pehle se maujood hai. Ruk rahe hain.");
    }

    if (await counters.findOne({ _id: "studentId" })) {
      throw new Error("Global counter pehle se maujood hai. Ruk rahe hain.");
    }

    const oldDocs = await students
      .find({})
      .sort({ createdAt: 1, _id: 1 })
      .toArray();

    if (oldDocs.length === 0) {
      throw new Error("Students collection empty hai.");
    }

    for (const doc of oldDocs) {
      if (
        typeof doc.name !== "string" ||
        !doc.name.trim() ||
        typeof doc.course !== "string" ||
        !doc.course.trim()
      ) {
        throw new Error(
          `Invalid name/course in record ${String(doc._id)}`
        );
      }
    }

    const migratedDocs = oldDocs.map((doc, index) => {
      const { _id, ...otherFields } = doc;

      return {
        ...otherFields,
        _id: index + 1,
      };
    });

    console.log("Original records:", oldDocs.length);
    console.log(
      "Records without userId:",
      oldDocs.filter((doc) => !doc.userId).length
    );

    // Rename original collection to preserve a complete backup.
    await students.rename(BACKUP_NAME);
    backupCreated = true;

    try {
      await db.collection("students").insertMany(migratedDocs);

      await counters.insertOne({
        _id: "studentId",
        sequence: migratedDocs.length,
      });

      const newCount = await db
        .collection("students")
        .countDocuments();

      if (newCount !== oldDocs.length) {
        throw new Error("Record count mismatch.");
      }

      const ids = await db
        .collection("students")
        .find({}, { projection: { _id: 1 } })
        .toArray();

      if (
        ids.some(
          (doc) =>
            !Number.isSafeInteger(doc._id) || doc._id <= 0
        )
      ) {
        throw new Error("Numeric ID verification failed.");
      }

      console.log("Migration successful!");
      console.log("Migrated records:", newCount);
      console.log("Numeric IDs: 1 to", newCount);
      console.log("Backup collection:", BACKUP_NAME);
    } catch (migrationError) {
      // Remove the incomplete new collection and restore original data.
      await db.collection("students").drop().catch(() => {});
      await db.collection(BACKUP_NAME).rename("students");
      backupCreated = false;

      await counters.deleteOne({ _id: "studentId" });

      throw migrationError;
    }
  } finally {
    await mongoose.disconnect();
  }
}

migrateStudents().catch((error) => {
  console.error("Migration stopped:", error.message);
  process.exitCode = 1;
});

