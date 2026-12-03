const express = require("express");
const proximityController = require("../controllers/proximityController");
const authController = require("../controllers/authController");

const router = express.Router();

router.use(authController.protect, authController.requireCompletedProfile);
router.route("/mainboard")
    .get(proximityController.getAllNearbyUsers, proximityController.displayAllUsers)
    .post(proximityController.activateLocation)
    .patch(proximityController.deactivateLocation);

router.route("/mainboard/users/:id")
    .post(proximityController.getAllNearbyUsers, proximityController.sendMeetRequest)

module.exports = router;

