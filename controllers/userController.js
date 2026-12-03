const User = require("../models/userModel");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const multer = require("multer");
const sharp = require("sharp");

//  websockets, sendEmail


// Helper functions
const sendResponse = (res, statusCode, status, doc)=>{
    res.status(statusCode).json({
        status: status,
        data: {
            doc
        }
    })
}
const filterObj = (obj, ...allowedFields)=> {
    let newObj = {};
    Object.keys(obj).forEach(el => {
        if (allowedFields.includes(el)) {
            newObj[el] = obj[el];
        }
    })
    return newObj;
}


const memoryStorage = multer.memoryStorage();
const fileFilter = (req, file, cb)=>{
    if(file.mimetype.startsWith("image")){
        return cb(null, true);
    }
    return cb(new AppError("Not an image, please upload only images", 400),false);
}

const upload = multer({
    storage: memoryStorage,
    fileFilter: fileFilter
});

exports.uploadUserPhoto = upload.single("photo");
exports.resizePhoto = catchAsync( async (req, res, next)=>{
    if (!req.file) return next();
    req.file.filename = `user-${req.user._id}-${Date.now()}.jpeg`;
    await sharp(req.file.buffer)
        .resize(500, 500)
        .toFormat("jpeg")
        .toFile(`public/img/${req.file.filename}`);
    next();
});
exports.updateProfile = catchAsync(async (req, res, next)=>{
    const {name, age, gender} = req.body;

    // Pflichtfelder validieren
    if (typeof name !== "string" || !name.trim() || age === undefined || age === null || age === "" || !gender) {
        return next(new AppError("Bitte alle Pflichtfelder ausfüllen", 400));
    }

    const parsedAge = Number(age);

    if (!Number.isInteger(parsedAge) || parsedAge < 12 || parsedAge > 120) {
        return next(new AppError("Bitte gib ein gültiges Alter ein", 400));
    }

    const user = await User.findByIdAndUpdate(
        req.user.id,
        {
            name: name.trim(),
            age: parsedAge,
            gender,
            isProfileCompleted: true,
        },
        {
            new: true,
            runValidators: true,
        }
    );

    if (!user) {
        return next(new AppError("User nicht gefunden", 404));
    }

    sendResponse(res, 200, "success", user);
});

exports.getMe = catchAsync(async (req, res, next)=>{
    req.params.id = req.user.id;
    next();
})
exports.updateMe = catchAsync(async (req, res, next)=>{
    console.log("Req.body:", req.body)
    const filter = filterObj(req.body, "name", "age", "gender","interests", "description");

    if(req.file){
        filter.photo = req.file.filename;
    }

    const user = await User.findByIdAndUpdate(req.user.id, filter,{
        new: true,
        runValidators: true
    })


    if(!user){
        return next(new AppError("No user found under that id", 404));
    }

    res.status(200).json({
        status: "success",
        data: {
            user
        }
    })
});
exports.deleteMe = catchAsync(async (req, res, next)=>{
    await User.findByIdAndUpdate(req.user.id, {active: false});
    sendResponse(res, 204, "success", null);
})

exports.getUser = catchAsync(async(req, res, next)=>{
    const user = await User.findById(req.params.id);
    if(!user){
        return next(new AppError("No user found with that id", 404));
    }
    return sendResponse(res, 200, "success", user);
});
exports.getAllUsers = catchAsync(async (req, res, next) => {
    const users = await User.find();

    sendResponse(res, 200, "success", {
        results: users.length,
        users
    });
});
exports.updateUser = catchAsync(async (req, res, next) => {
    const user = await User.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
            new: true,
            runValidators: true
        }
    );

    if (!user) {
        return next(new AppError("No user found with that id", 404));
    }

    sendResponse(res, 200, "success", { user });
});
exports.deleteUser = catchAsync(async (req, res, next) => {
    const user = await User.findByIdAndDelete(req.params.id);
    if(!user){
        return next(new AppError("No user found with that id"))
    }

    sendResponse(res, 204, "success", user);
});
