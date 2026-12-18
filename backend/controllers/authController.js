
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

// Generate JWT token
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
};

// Register new user
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        message:
          "Valid name, email and password are required. Password must be 8-128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "student",
    });

    const token = generateToken(user);

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    next(error);
  }
};


// Login existing user
const login = async (req, res, next) => {
  try {
    console.log("LOGIN FUNCTION CALLED");

    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      password.length === 0 ||
      password.length > 128
    ) {
      return res.status(400).json({
        message: "Valid email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    console.log("LOGIN EMAIL RECEIVED:", JSON.stringify(normalizedEmail));
    console.log("LOGIN DATABASE:", User.db.name);

    // STEP 1: Find user in MongoDB
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    console.log("LOGIN STEP 1: User lookup completed");
    console.log("USER FOUND:", Boolean(user));

    // Return error if user does not exist
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // STEP 2: Compare entered password with hashed password
    if (
      typeof user.password !== "string" ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    console.log("LOGIN STEP 2: Password matched");

    // STEP 3: Generate JWT
    const token = generateToken(user);

    console.log("LOGIN STEP 3: JWT generated");

    // STEP 4: Store JWT in an HTTP-only cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    // STEP 5: Send successful response
    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error.message);
    next(error);
  }
};


// // Login existing user
// const login = async (req, res, next) => {
//   try {
//     console.log("LOGIN FUNCTION CALLED");
//     console.log("LOGIN EMAIL:", req.body?.email);

//     const { email, password } = req.body;

//     if (
//       typeof email !== "string" ||
//       typeof password !== "string" ||
//       !email.trim() ||
//       password.length === 0 ||
//       password.length > 128
//     ) {
//       return res.status(400).json({
//         message: "Valid email and password are required",
//       });
//     }
//     console.log("LOGIN STEP 1: User lookup completed");
//     console.log("USER FOUND:", Boolean(user));

//     const normalizedEmail = email.trim().toLowerCase();

//     const user = await User.findOne({
//       email: normalizedEmail,
//     }).select("+password");


//     console.log(user);
  

//     console.log("USER FOUND:", Boolean(user));
//     console.log(
//       "PASSWORD HASH FORMAT:",
//       typeof user?.password === "string" &&
//       /^\$2[aby]\$/.test(user.password)
//     );

//     if (!user) {
//       return res.status(401).json({
//         message: "Invalid email or password",
//       });
//     }

//     if (
//       typeof user.password !== "string" ||
//       !(await bcrypt.compare(password, user.password))
//     ) {
//       return res.status(401).json({
//         message: "Invalid email or password",
//       });
//     }
//     console.log("LOGIN STEP 2: Password matched");

//     const token = generateToken(user);

//     console.log("LOGIN STEP 3: JWT generated");

//     res.cookie("token", token, {
//       httpOnly: true,
//       secure: process.env.NODE_ENV === "production",
//       sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
//       maxAge: 15 * 60 * 1000,
//       path: "/",
//     });

//     return res.status(200).json({
//       message: "Login successful",
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//       },
//     });
//     // } catch (error) {
//     //   console.error("LOGIN ERROR:", error);
//     //   next(error);
//     // }


//   } catch (error) {
//     console.error("LOGIN ERROR MESSAGE:", error.message);
//     console.error("LOGIN ERROR STACK:", error.stack);
//     next(error);
//   }

// };

// Allow a logged-in user to update only their own display name.
const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body || {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
      return res.status(400).json({ message: "Name must be between 1 and 80 characters." });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { name: name.trim() },
      { new: true, runValidators: true }
    ).select("_id name email role");

    if (!updatedUser) return res.status(404).json({ message: "User account not found." });

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Logout
const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  return res.status(200).json({
    message: "Logged out successfully",
  });
};

module.exports = {
  register,
  login,
  updateProfile,
  logout,
};
