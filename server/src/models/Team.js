const mongoose = require("mongoose");

const userRef = {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
};


const teamSchema = new mongoose.Schema({

    challenge: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Challenge",
        required: true
    },

    name: {
        type: String,
        trim: true,
        required: true,
        minlength: 3,
        maxlength: 60
    },

    lead: userRef,

    members: [userRef],

    pending: [userRef]

}, {
    timestamps: true
});

teamSchema.index(
    { challenge: 1, members: 1 },
    { unique: true }
);

teamSchema.index(
    { challenge: 1, name: 1 },
    {
        unique: true,
        collation: {
            locale: "en",
            strength: 2
        }
    }
);

teamSchema.index({ members: 1 });

teamSchema.index({ pending: 1 });

module.exports = mongoose.model("Team", teamSchema);