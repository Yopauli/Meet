const express = require("express");
const pushController = require("../controllers/pushController");
const authController = require("../controllers/authController");

const router = express.Router();

router.use(authController.protect)
router.route("/subscribe")
    .post(authController.requireCompletedProfile, pushController.subscribe)

// router.route("/unsubscribe")
//     .patch(pushController.unsubscribe)
//
// router.route("/sendPush")
//     .post(pushController.sendTestPush)

module.exports = router;