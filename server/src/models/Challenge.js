const mongoose = require("mongoose");

const challengeSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Challenge title is required"],
            trim: true,
            minlength: 5,
            maxlength: 100
        },

        description: {
            type: String,
            required: [true, "Challenge description is required"],
            trim: true,
            minlength: 20,
            maxlength: 3000
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Web Development",
                "Artificial Intelligence",
                "Machine Learning",
                "App Development",
                "Blockchain",
                "Cybersecurity",
                "Other"
            ]
        },

        difficulty: {
            type: String,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner"
        },

        status: {
            type: String,
            enum: ["open", "closed", "completed"],
            default: "open"
        },

        tags: {
            type: [String],
            default: []
        },

        teamSize: {
            min: {
                type: Number,
                required: true,
                min: 1
            },
            max: {
                type: Number,
                required: true,
                min: 1
            }
        },

        deadline: {
            type: Date,
            required: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Database indexes for commonly queried fields
challengeSchema.index({ status: 1, createdAt: -1 });
challengeSchema.index({ category: 1, status: 1 });
challengeSchema.index({ createdBy: 1 });

const Challenge = mongoose.model("Challenge", challengeSchema);

module.exports = Challenge;