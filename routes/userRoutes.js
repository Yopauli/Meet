const express = require("express");
const userController = require("../controllers/userController");
const authController = require("../controllers/authController");

const router = express.Router();

// Authentication
router.post("/signUp", authController.signUp);
router.post("/login", authController.login);
router.post("/forgotPassword", authController.forgotPassword);
router.patch("/resetPassword/:token", authController.resetPassword);

// Logged in users
router.use(authController.protect);
router.patch("/onboarding", userController.updateProfile, userController.updateMe);
router.post("/me/changeMyPassword", authController.requireCompletedProfile, authController.changePassword);
router.patch("/me/photo",
    authController.requireCompletedProfile,
    userController.uploadUserPhoto,
    userController.resizePhoto,
    userController.updateMe);

router
    .route("/me")
    .get(authController.requireCompletedProfile, userController.getMe, userController.getUser)
    .patch(authController.requireCompletedProfile, userController.updateMe)
    .delete(authController.requireCompletedProfile, userController.deleteMe);


// Restrict to admins
router.use(authController.restrictTo("admin"));
router
    .route("/")
    .get(userController.getAllUsers)

router
    .route("/:id")
    .get(userController.getUser)
    .patch(userController.updateUser)
    .delete(userController.deleteUser);

module.exports = router;