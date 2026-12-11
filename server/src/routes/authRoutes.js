
const express = require("express");

const router = express.Router();

const {
    registerUser,loginUser,getMe
} = require("../controllers/authController");

// Registration route
router.post("/register", registerUser);

// Login route
router.post("/login", loginUser);

// Get logged-in user profile route
router.get("/me", getMe);

module.exports = router;
