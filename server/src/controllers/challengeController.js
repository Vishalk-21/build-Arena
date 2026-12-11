const Challenge = require("../models/Challenge");

// Create Challenge
const createChallenge = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            difficulty,
            tags,
            teamSize,
            deadline
        } = req.body;

        // 1. Validate required fields
        if (
            !title ||
            !description ||
            !category ||
            !teamSize ||
            !deadline
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        // 2. Validate team size
        if (
            !Number.isInteger(teamSize.min) ||
            !Number.isInteger(teamSize.max) ||
            teamSize.min < 1 ||
            teamSize.max < teamSize.min
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid team size"
            });
        }

        // 3. Validate deadline
        const deadlineDate = new Date(deadline);

        if (
            Number.isNaN(deadlineDate.getTime()) ||
            deadlineDate <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Deadline must be a valid future date"
            });
        }

        // 4. Create challenge
        const challenge = await Challenge.create({
            title,
            description,
            category,
            difficulty,
            tags,
            teamSize,
            deadline: deadlineDate,

            // Get organizer ID from authenticated user
            createdBy: req.user.userId
        });

        // 5. Send response
        return res.status(201).json({
            success: true,
            message: "Challenge created successfully",
            challenge
        });

    } catch (error) {
        console.error("Create challenge error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};




// Get All Challenges


const getAllChallenges = async (req, res) => {
    try {
        // 1. Read query parameters
        const {
            category,
            difficulty,
            status,
            search
        } = req.query;

        // 2. Pagination
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        // 3. Build database filter
        const filter = {};

        if (category) {
            filter.category = category;
        }

        if (difficulty) {
            filter.difficulty = difficulty;
        }

        if (status) {
            filter.status = status;
        } else {
            filter.status = "open";
        }

        // 4. Search by title
        if (search && search.trim()) {
            const safeSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.title = {
                $regex: safeSearch,
                $options: "i"
            };
        }

        // 5. Fetch challenges
        const challenges = await Challenge.find(filter)
            .populate("createdBy", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        // 6. Count matching challenges
        const total = await Challenge.countDocuments(filter);

        // 7. Return response
        return res.status(200).json({
            success: true,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            challenges
        });

    } catch (error) {
        console.error("Get challenges error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


const mongoose = require("mongoose");

// Get Single Challenge
const getChallengeById = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Validate MongoDB ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid challenge ID"
            });
        }

        // 2. Find challenge
        const challenge = await Challenge.findById(id)
            .populate("createdBy", "name");

        // 3. Check whether challenge exists
        if (!challenge) {
            return res.status(404).json({
                success: false,
                message: "Challenge not found"
            });
        }

        // 4. Return challenge
        return res.status(200).json({
            success: true,
            challenge
        });

    } catch (error) {
        console.error("Get challenge error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};



// Update Challenge
const updateChallenge = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Validate ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid challenge ID"
            });
        }

        // 2. Find challenge
        const challenge = await Challenge.findById(id);

        if (!challenge) {
            return res.status(404).json({
                success: false,
                message: "Challenge not found"
            });
        }

        // 3. Check ownership or admin role
        const isOwner =
            challenge.createdBy.toString() ===
            req.user.userId.toString();

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this challenge"
            });
        }

        // 4. Allow only approved fields
        const allowedFields = [
            "title",
            "description",
            "category",
            "difficulty",
            "status",
            "tags",
            "teamSize",
            "deadline"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        // 5. Validate deadline if provided
        if (updates.deadline !== undefined) {
            const deadlineDate = new Date(updates.deadline);

            if (
                Number.isNaN(deadlineDate.getTime()) ||
                deadlineDate <= new Date()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Deadline must be a valid future date"
                });
            }

            updates.deadline = deadlineDate;
        }

        // 6. Validate team size if provided
        if (updates.teamSize !== undefined) {
            const { min, max } = updates.teamSize;

            if (
                !Number.isInteger(min) ||
                !Number.isInteger(max) ||
                min < 1 ||
                max < min
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid team size"
                });
            }
        }

        // 7. Update database
        const updatedChallenge = await Challenge.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        ).populate("createdBy", "name");

        return res.status(200).json({
            success: true,
            message: "Challenge updated successfully",
            challenge: updatedChallenge
        });

    } catch (error) {
        console.error("Update challenge error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};




// Delete Challenge


const deleteChallenge = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Validate ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid challenge ID"
            });
        }

        // 2. Find challenge
        const challenge = await Challenge.findById(id);

        if (!challenge) {
            return res.status(404).json({
                success: false,
                message: "Challenge not found"
            });
        }

        // 3. Check ownership or admin role
        const isOwner =
            challenge.createdBy.toString() ===
            req.user.userId.toString();

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this challenge"
            });
        }

        // 4. Delete challenge
        await Challenge.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Challenge deleted successfully"
        });

    } catch (error) {
        console.error("Delete challenge error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


module.exports = {
    createChallenge,
    getAllChallenges,
    getChallengeById,
    updateChallenge,
    deleteChallenge
};