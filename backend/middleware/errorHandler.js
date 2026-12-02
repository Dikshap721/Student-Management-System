
const errorHandler = (err, req, res, next) => {
  console.error("\n========== BACKEND ERROR ==========");
  console.error("Request:", req.method, req.originalUrl);
  console.error("Message:", err?.message);
  console.error("Stack:", err?.stack);
  console.error("===================================\n");

  if (res.headersSent) {
    return next(err);
  }

  return res.status(err.status || 500).json({
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Internal Server Error",
  });
};

module.exports = errorHandler;





// const errorHandler = (err, req, res, next) => {
//   console.error(err);

//   if (res.headersSent) {
//     return next(err);
//   }

//   res.status(err.status || 500).json({
//     message: err.status
//       ? err.message
//       : "Internal Server Error",
//   });
// };

// module.exports = errorHandler;