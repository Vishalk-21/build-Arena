
/* =====================================================
   IMPORT DEPENDENCIES
===================================================== */

const mongoose = require("mongoose");

const Team = require("../models/Team");
const Challenge = require("../models/Challenge");
const User = require("../models/User");


/* =====================================================
   HELPER FUNCTION: ERROR RESPONSE
===================================================== */

function fail(res, status, message) {

    return res.status(status).json({
        success: false,
        message
    });

}


/* =====================================================
   HELPER FUNCTION: VALIDATE OPEN CHALLENGE
===================================================== */

async function openChallenge(id, res) {

    // Validate MongoDB ObjectId
    if (!mongoose.isObjectIdOrHexString(id)) {

        fail(res, 400, "Invalid challenge ID");

        return null;
    }

    // Find challenge in database
    const challenge = await Challenge.findById(id);

    // Check whether challenge exists
    if (!challenge) {

        fail(res, 404, "Challenge not found");

        return null;
    }

    // Check challenge status and deadline
    if (
        challenge.status !== "open" ||
        challenge.deadline <= new Date()
    ) {

        fail(res, 409, "Challenge is closed or expired");

        return null;
    }

    return challenge;
}


/* =====================================================
   1. CREATE TEAM
===================================================== */

exports.createTeam = async (req, res) => {

    // Extract request body
    const { challengeId, name } = req.body || {};

    // Validate team name
    if (
        typeof name !== "string" ||
        name.trim().length < 3 ||
        name.trim().length > 60
    ) {

        return fail(
            res,
            400,
            "Team name must be 3 to 60 characters"
        );
    }

    // Validate challenge
    const challenge = await openChallenge(challengeId, res);

    if (!challenge) {
        return;
    }

    // Get authenticated user's ID
    const lead = req.user.userId;

    // Create new team
    const team = await Team.create({

        challenge: challenge._id,

        name: name,

        lead: lead,

        members: [lead]

    });

    // Return successful response
    return res.status(201).json({
        success: true,
        team
    });

};


/* =====================================================
   2. GET MY TEAMS
===================================================== */

exports.myTeams = async (req, res) => {

    // Find all teams containing the authenticated user
    const teams = await Team.find({
        members: req.user.userId
    })

        // Exclude pending invitations
        .select("-pending")

        // Populate member details
        .populate(
            "members",
            "name skills"
        )

        // Populate challenge details
        .populate(
            "challenge",
            "title deadline status teamSize"
        );

    // Return user's teams
    return res.json({
        success: true,
        teams
    });

};


/* =====================================================
   3. GET MY INVITATIONS
===================================================== */

exports.myInvitations = async (req, res) => {

    // Find teams where user's invitation is pending
    const invitations = await Team.find({
        pending: req.user.userId
    })

        // Select required fields
        .select("name lead challenge")

        // Populate team leader details
        .populate(
            "lead",
            "name"
        )

        // Populate challenge details
        .populate(
            "challenge",
            "title deadline status"
        );

    // Return pending invitations
    return res.json({
        success: true,
        invitations
    });

};


/* =====================================================
   4. INVITE USER TO TEAM
===================================================== */

exports.invite = async (req, res) => {

    /* -------------------------------
       Step 1: Extract request data
    ------------------------------- */

    const { id } = req.params;

    const email = req.body?.email;


    /* -------------------------------
       Step 2: Validate input
    ------------------------------- */

    if (
        !mongoose.isObjectIdOrHexString(id) ||
        typeof email !== "string" ||
        !email.trim()
    ) {

        return fail(
            res,
            400,
            "Valid team ID and email required"
        );
    }


    /* -------------------------------
       Step 3: Find team
    ------------------------------- */

    const team = await Team.findById(id);

    if (!team) {

        return fail(
            res,
            404,
            "Team not found"
        );
    }


    /* -------------------------------
       Step 4: Verify team leader
    ------------------------------- */

    if (!team.lead.equals(req.user.userId)) {

        return fail(
            res,
            403,
            "Only the team lead can invite"
        );
    }


    /* -------------------------------
       Step 5: Validate challenge
    ------------------------------- */

    const challenge = await openChallenge(
        team.challenge,
        res
    );

    if (!challenge) {
        return;
    }


    /* -------------------------------
       Step 6: Find invited user
    ------------------------------- */

    const target = await User.findOne({

        email: email.trim().toLowerCase()

    }).select("_id");

    if (!target) {

        return fail(
            res,
            404,
            "User not found"
        );
    }


    /* -------------------------------
       Step 7: Check existing membership
    ------------------------------- */

    const existingTeam = await Team.exists({

        challenge: team.challenge,

        members: target._id

    });

    if (existingTeam) {

        return fail(
            res,
            409,
            "User already belongs to a team in this challenge"
        );
    }


    /* -------------------------------
       Step 8: Create invitation
       using atomic update
    ------------------------------- */

    const result = await Team.updateOne(

        // Filter conditions
        {
            _id: id,

            lead: req.user.userId,

            pending: {
                $ne: target._id
            },

            members: {
                $ne: target._id
            },

            $expr: {

                $lt: [

                    {
                        $size: "$members"
                    },

                    challenge.teamSize.max

                ]

            }
        },

        // Update operation
        {
            $addToSet: {
                pending: target._id
            }
        }

    );


    /* -------------------------------
       Step 9: Verify update result
    ------------------------------- */

    if (!result.modifiedCount) {

        return fail(
            res,
            409,
            "Team full or invitation already exists"
        );
    }


    /* -------------------------------
       Step 10: Return response
    ------------------------------- */

    return res.status(201).json({

        success: true,

        message: "Invitation created"

    });

};


/* =====================================================
   5. RESPOND TO TEAM INVITATION
===================================================== */

exports.respond = async (req, res) => {

    /* -------------------------------
       Step 1: Extract request data
    ------------------------------- */

    const { id } = req.params;

    const action = req.body?.action;

    const me = req.user.userId;


    /* -------------------------------
       Step 2: Validate request
    ------------------------------- */

    if (
        !mongoose.isObjectIdOrHexString(id) ||
        !["accept", "reject"].includes(action)
    ) {

        return fail(
            res,
            400,
            "Provide a valid team ID and action accept or reject"
        );
    }


    /* -------------------------------
       Step 3: Create query filter
    ------------------------------- */

    const filter = {

        _id: id,

        pending: me

    };


    /* -------------------------------
       Step 4: Find pending invitation
    ------------------------------- */

    const team = await Team.findOne(filter);

    if (!team) {

        return fail(
            res,
            404,
            "No pending invitation for you"
        );
    }


    /* -------------------------------
       Step 5: Prepare update operation
    ------------------------------- */

    const update = {

        $pull: {
            pending: me
        }

    };


    /* -------------------------------
       Step 6: Handle acceptance
    ------------------------------- */

    if (action === "accept") {

        // Validate challenge
        const challenge = await openChallenge(
            team.challenge,
            res
        );

        if (!challenge) {
            return;
        }

        // Check available team capacity
        filter.$expr = {

            $lt: [

                {
                    $size: "$members"
                },

                challenge.teamSize.max

            ]

        };

        // Add user to members array
        update.$addToSet = {

            members: me

        };

    }


    /* -------------------------------
       Step 7: Execute atomic update
    ------------------------------- */

    const result = await Team.updateOne(
        filter,
        update
    );


    /* -------------------------------
       Step 8: Verify update result
    ------------------------------- */

    if (!result.modifiedCount) {

        return fail(
            res,
            409,
            "Team full or invitation already handled"
        );
    }


    /* -------------------------------
       Step 9: Return response
    ------------------------------- */

    return res.json({

        success: true,

        message:
            action === "accept"
                ? "Joined team"
                : "Invitation rejected"

    });

};
