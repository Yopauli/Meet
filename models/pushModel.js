const mongoose = require("mongoose");

// new mongoose.Schema
const pushNotificationSchema = new mongoose.Schema(
    {
        // gibt standardmäßig nur die ID zurück, bei Push.findOne(...).populate("userId") wird es erst gefüllt mit dem Objekt selber
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        pushEnabled: {
            type: Boolean,
            default: true,
        },

        subscription: {
            endpoint: {
                type: String,
                required: true,
            },
            keys: {
                p256dh: {
                    type: String,
                    required: true,
                },
                auth: {
                    type: String,
                    required: true,
                },
            },
        },
    },
    { timestamps: true }
);

pushNotificationSchema.index(
    { "subscription.endpoint": 1 },
    { unique: true }
);

// mongoose.model
const Push = mongoose.model("Push", pushNotificationSchema);

module.exports = Push;