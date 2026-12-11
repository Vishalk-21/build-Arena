const express = require("express");

const {
    createChallenge,
    getAllChallenges,
    getChallengeById,
    updateChallenge,
    deleteChallenge
} = require("../controllers/challengeController");

const protect = require("../middleware/authMiddleware");

const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Public routes
router.get("/", getAllChallenges);
router.get("/:id", getChallengeById);

// Protected routes
router.post(
    "/",
    protect,
    authorizeRoles("organizer", "admin"),
    createChallenge
);

router.patch(
    "/:id",
    protect,
    authorizeRoles("organizer", "admin"),
    updateChallenge
);

router.delete(
    "/:id",
    protect,
    authorizeRoles("organizer", "admin"),
    deleteChallenge
);


module.exports = router;