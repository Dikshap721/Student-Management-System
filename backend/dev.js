
require("dotenv").config();

console.log("JWT_SECRET loaded:", Boolean(process.env.JWT_SECRET));

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");



const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");

const userRoutes = require("./routes/userRoutes");

const logger = require("./middleware/logger");
const errorHandler = require("./middleware/errorHandler");

const app = express();
console.log("ACTIVE BACKEND FILE:", __filename);


const PORT = process.env.PORT || 5000;

// CORS


app.use((req, res, next) => {
  console.log("REQUEST RECEIVED:", req.method, req.originalUrl);
  next();
});


//const cors = require("cors");



const corsOptions = {
  origin: [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:5177",
    "http://localhost:5178",
    "http://localhost:5179",
    "http://localhost:5180",
    "http://localhost:5181",
    "http://localhost:5182",
  ],
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));


app.use(
  cors({
    origin: function (origin, callback) {
      const allowedOrigins = [
        "http://localhost:5173",
        "http://localhost:5182",
      ];

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);


app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.originalUrl);

  res.on("finish", () => {
    console.log("RESPONSE STATUS:", res.statusCode);
  });

  next();
});

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(logger);

// Routes: only once
app.use("/auth", authRoutes);
app.use("/students", studentRoutes);

app.use("/users", userRoutes);

console.log("STUDENT ROUTE REGISTERED");


app.get("/test-check", (req, res) => {
  console.log("TEST ROUTE HIT");
  res.json({ message: "Correct backend is responding" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

// Error handler
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    await mongoose.connect(
      process.env.MONGO_URI ||
      "mongodb://127.0.0.1:27017/studentDB"
    );

    console.log("MongoDB connected successfully");

    process.on("uncaughtException", (error) => {
      console.error("UNCAUGHT EXCEPTION:", error);
    });

    process.on("unhandledRejection", (error) => {
      console.error("UNHANDLED REJECTION:", error);
    });

    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(
      "MongoDB connection failed:",
      error.message
    );
  }
}

startServer();
