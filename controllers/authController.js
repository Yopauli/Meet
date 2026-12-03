const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const User = require("../models/userModel");
const jwt = require("jsonwebtoken");
const {promisify} = require("util");
const Email = require("../utils/email");
const crypto = require("crypto");


const signToken = id => {
    return jwt.sign({id}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

const createSendToken = (user, statusCode, res)=>{
    const token = signToken(user._id);
    const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000)
    };

    if(process.env.NODE_ENV === "production") cookieOptions.secure = true;

    res.cookie("jwt", token, cookieOptions);

    user.password = undefined;

    res.status(statusCode).json({
        status: "success",
        token,
        data: {
            user
        }
    })
}

exports.signUp = catchAsync( async (req, res)=>{

        const newUser = await User.create({
            email: req.body.email,
            password: req.body.password,
            passwordConfirm: req.body.passwordConfirm
        });

        await new Email(newUser).sendWelcome();

        createSendToken(newUser, 201, res);
});

exports.login = catchAsync(async (req, res, next)=>{
    const {email, password} = req.body;

    if(!req.body.email || !req.body.password){
        return next(new AppError("Please provide email and password", 400));
    }
    const user = await User.findOne({email}).select("+password");
    console.log(user);

    // warum ein await?
    if(!user || !(await user.comparePassword(password, user.password))){
        return next(new AppError("email or password is wrong", 401))
    }

    createSendToken(user, 200, res);
})

exports.protect = catchAsync(async (req, res, next)=>{
    //
    let token;
    if(req.headers.authorization || req.headers.authorization.startsWith("Bearer")){
        token = req.headers.authorization.split(" ")[1];
    }
    if(!token){
        return next(new AppError("You are not logged in", 400));
    }
    console.log(token);

    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    // decoded = {iat, exp, id}


    const currentUser = await User.findById(decoded.id);

    if(!currentUser){
        return next(new AppError("Der zugehörige Token zu diesem User existiert nicht mehr", 401))
    }

    if(currentUser.changePasswordAfter(decoded.iat)){
        return next(new AppError("Nutzer hat kürzlich sein Passwort geändert, bitte logge dich erneut ein", 401));
    }

    req.user = currentUser;
    next();
});

exports.requireCompletedProfile = (req, res, next)=>{
    if(!req.user){
        return next(new AppError("Nicht autorisiert, bitte registriere dich", 401));
    }
    if(!req.user.isProfileCompleted){
        return next(new AppError("Bitte vervollständige dein Profil", 401));
    }

    next();
}

exports.forgotPassword = async (req, res, next)=>{
    const {email} = req.body;

    const user = await User.findOne({email})

    if(!user){
        return next(new AppError("Email Adresse is ungültig", 404));
    }

    // generate the token
    const resetToken = user.createForgotPassWordToken();
    await user.save({validateBeforeSave: false});

    try{
        const resetUrl = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`
        await new Email(user, resetUrl).sendForgotPassword();

        res.status(200).json({
            status: "success",
            message: "Token send to email, "
        })
    } catch(err){
        this.passwordResetToken = undefined;
        this.passwordResetTokenExpires = undefined;
        await user.save({ validateBeforeSave: false });

        res.status(500).json({
            status: "fail",
            message: "Etwas ist schiefgelaufen, probiere es später erneut"
        })
    }
}

exports.changePassword = async (req, res, next)=>{
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetTokenExpires: {$gt: Date.now()}
    })


    if(!user){
        return next(new AppError("Token ist ungültig oder abgelaufen", 401));
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    user.passwordResetToken = undefined;
    user.passwordResetTokenExpires = undefined;
    await user.save();

    createSendToken(user, 200, res);
}

exports.resetPassword = async (req, res, next)=>{
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetTokenExpires: {$gt: Date.now()}
        })


    if(!user){
        return next(new AppError("Token ist ungültig oder abgelaufen", 400));
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;
    user.passwordResetToken = undefined;
    user.passwordResetToken = undefined;

    await user.save();

    createSendToken(user, 200, res);

}

exports.restrictTo = (...roles) => {
    return (req, res, next) => {
        // roles ['admin', 'lead-guide']. role='user'
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError('You do not have permission to perform this action', 403)
            );
        }

        next();
    };
};

// GeoJson, Testskript Websockets

