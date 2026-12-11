
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        minlength: 8,
        select: false
    },

    skills: {
        type: [String],
        default: []
    },

    avatar: {
        type: String,
        default: ""
    },

    role: {
        type: String,
        enum: ["user", "organizer", "admin"],
        default: "user"
    }

}, {
    timestamps: true
});

const User = mongoose.model("User", userSchema);

module.exports = User;
