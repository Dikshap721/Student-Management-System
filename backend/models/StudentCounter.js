
// const mongoose = require("mongoose");

// const studentCounterSchema = new mongoose.Schema(
//   {
//     userId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     sequence: {
//       type: Number,
//       default: 0,
//       min: 0,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// // Each user has their own counter
// studentCounterSchema.index(
//   { userId: 1 },
//   { unique: true }
// );

// module.exports = mongoose.model(
//   "StudentCounter",
//   studentCounterSchema
// );



// const mongoose = require("mongoose");

// const studentCounterSchema = new mongoose.Schema({
//   _id: {
//     type: String,
//     required: true,
//   },
//   sequence: {
//     type: Number,
//     default: 0,
//     min: 0,
//   },
// });

// module.exports = mongoose.model(
//   "StudentCounter",
//   studentCounterSchema
// );



const mongoose = require("mongoose");

const studentCounterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  sequence: {
    type: Number,
    default: 0,
    min: 0,
  },
});

module.exports = mongoose.model(
  "StudentCounter",
  studentCounterSchema
);
