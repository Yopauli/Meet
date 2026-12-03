const User = require("../models/userModel");
const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
// const pushController = require("./pushController");

const checkData = (coordinates, description = null, next)=>{
    const validCoordinates = Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every((value) =>
            typeof value === "number" && Number.isFinite(value)) &&
        coordinates[0] >= -180 &&
        coordinates[0] <= 180 &&
        coordinates[1] >= -90 &&
        coordinates[1] <= 90;

    console.log(coordinates);

    const validDescription = description === null || (typeof description === "string" && description.trim().length >= 1 && description.trim().length <= 200);
    if (!validCoordinates ||!validDescription){
        return next(new AppError("Ungültige Daten!", 400));
    }

}

exports.getAllNearbyUsers =  catchAsync(async (req, res, next)=>{
    const {coordinates} = req.body;

    checkData(coordinates, null, next);
    // Aggregation Pipeline: Array of Objects
    const nearbyUsers = await User.aggregate([
        {
            $geoNear: {
                near: {
                    type: "Point",
                    coordinates
                },
                distanceField: "distance",
                query: {
                    _id: { $ne: req.user._id },
                    locationExpires: { $gt: new Date() },
                    isLive: true
                }
            }
        },
        {
            $addFields: {
               distance: {
                   $multiply: [
                       { $round: [{ $divide: ["$distance", 10] }, 0] },
                       10
                   ]
               },
                minutesUntilExpiration: {
                    $round: [
                        {
                            $divide: [
                                { $subtract: ["$locationExpires", "$$NOW"] },
                                60000
                            ]
                        },
                        0
                    ]
                }
            }
        },
        {
            $sort: {
                locationExpires: -1
            }
        },
        {
            $project: {
                name: 1,
                age: 1,
                gender: 1,
                photo: 1,
                description: 1,
                distance: 1,
                locationDescription: 1,
                minutesUntilExpiration: 1

            }
        },
    ]);
    // nearbyUsers empty => activateLocation => a. Push direkt b. Push activateLocation anderer User

    req.nearbyUsers = nearbyUsers;
    next();

});

exports.displayAllUsers = async (req, res, next)=>{
    if(!req.nearbyUsers){
        return next(new AppError("Keine User in deiner Nähe!", 404));
    }

    const users = req.nearbyUsers;

    res.status(200).json({
        status: "success",
        users

    })
}

const allowedDuration = [30, 60, 120, 240]

exports.activateLocation = catchAsync(async (req, res, next)=> {

    const user = req.user;

    const {coordinates, duration, locationDescription} = req.body;

    if(!allowedDuration.includes(duration)){
        return next(new AppError("Bitte wähle aus eine der Optionen aus!", 400));
    }
    checkData(coordinates, locationDescription, next);

    const lng = Number(coordinates[0]);
    const lat = Number(coordinates[1]);

    // 3. Standort als Valides GeoJSON-Objekt aufbauen
    const locationData = {
        type: "Point",
        coordinates: [lng, lat]
    };


    user.isLive = true;
    user.locationExpires = Date.now() + duration * 60 * 1000;
    user.location = locationData;
    user.locationDescription = locationDescription;

    await user.save({ validateModifiedOnly: true });

    // push an alle nearbyUsers

    const nearbyUsers = await User.find({
        location: { // Name des GeoJSON-Feldes in deinem Mongoose-Schema
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: coordinates
                }
                // Optional: $maxDistance: 5000 (in Metern)
            }
        },
        _id: { $ne: req.user._id },
        locationExpires: { $gt: new Date() },
        isLive: true
    });


    res.status(200).json({
        status: "success",
        data: {
            user
        }
    })

});

exports.deactivateLocation = catchAsync(async (req, res, next)=>{
    const user = req.user;

    if(!user){
        return next(new AppError("No user found", 400));
    }

    req.user.isLive = false;
    req.user.location = undefined;
    req.user.locationExpires = undefined;

    await user.save({validateBeforeSave: false});

    res.status(200).json({
        status: "success",
        data: {
            user
        }
    })
});

exports.validatePosition = (req, res, next)=>{
    // if Position unverändert true sendPush an fromUser "accepted"
    // else sendPush an fromUser "denied"
    // jetzt wird user gepusht ob pos noch gleich ist

}

exports.sendMeetRequest = catchAsync(async (req, res, next)=>{

    if(req.nearbyUsers.length === 0){
        return next(new AppError("Keine Nutzer in deiner Umgebung, du kannst keine Anfragen verschicken!", 404));
    }

    if(!req.user.isLive){
        return next(new AppError("Du musst dich sichtbar schalten!", 404))
    }

    const fromUser = req.user.name;
    const toUser = await User.findById(req.params.id);

    const message = `Demo Push von ${fromUser} an Nutzer ${toUser.name} gesendet`;

    res.status(200).json({
        status: "success",
        message
    })

    // sendPush an toUser

});



