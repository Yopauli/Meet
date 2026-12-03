// subscribe, unsubscribe, sendTestPush
const catchAsync = require("../utils/catchAsync");
const Push = require("../models/pushModel");
const AppError = require("../utils/appError");



exports.subscribe = catchAsync(async (req, res, next)=>{
    // userID kommt aus dem authController
    const userId = req.user.id;
    const subscription = req.body;

    // sinnvoller hier einen AppError zu werfen?
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return next(new AppError("Fehler", 400));
    }

    const push = await Push.findOneAndUpdate(
        // 1. Wonach suchen?
        { "subscription.endpoint": subscription.endpoint },

        // 2. Was aktualisieren?
        {
            $set: {
                userId,
                subscription,
                pushEnabled: true
            }
        },
        // 3. Optionen
        {
            new: true,
            upsert: true,
            runValidators: true
        }
    );
    const message = "Gültige Subscription vorhanden!"
    res.status(200).json({
        status: "success",
        message

    })


});

exports.unsubscribe = async (req, res, next)=>{
    const sub = await Push.findOne
}


// exports.sendPushNewNearUser = (req, res, next)=>{
//
// }
//
// exports.sendPushFromUserToUser = (fromUser, toUser)=>{
//     // prüfen ob fromUser subscribe true => prüfen ob toUser subscribe true
//
// }

exports.isPushEnabled = async (req, res, next)=>{
    const push = await Push.findOne({userId: req.user._id});
    if(!push.isEnabled){
        return next(new AppError("Push Nachrichten sind nicht aktiviert!", 404));
    }
}





