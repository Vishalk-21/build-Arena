const router = require("express").Router();

const protect = require("../middleware/authMiddleware");

const teams = require("../controllers/teamController");

router.use(protect);

router.post("/", teams.createTeam);

router.get("/mine", teams.myTeams);

router.get("/invitations", teams.myInvitations);

router.post("/:id/invitations", teams.invite);

router.patch("/:id/invitations/me", teams.respond);

module.exports = router;