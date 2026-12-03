const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcrypt");
const crypto = require("crypto");


const userSchema = new mongoose.Schema({
    name: {
        type: String,
    },
    age: {
        type: Number,
        min: 12,
        max: 99,
    },

    gender: {
        type: String,
        enum: ["male", "female", "divers"],
    },

    interests: [{
        type: String,
        max: 10
    }],

    description: String,
    photo: {
        type: String,
        default: "default.jpg"
    },

    email: {
        type: String,
        required: [true, "Please enter a email"],
        unique: true,
        // validate erwartet ein Array mit zwei Werten
        validate:[validator.isEmail, "please provide an email"],
        lowercase: true,
        select: false
    },
    role:{
        type:String,
        enum: ["user", "admin"],
        default: "user",
        select: false
    },
    password: {
        type: String,
        required: [true, "please provide a password"],
        minLength: 8,
        select: false

    },
    passwordConfirm: {
        type: String,
        required: [true, "please confirm your password"],
        validate: {
            validator: function(el){
                return el === this.password;
            },
            message: "Passwords are not the same!"
        }
    },
    passwordChangedAt: {
        type: Date,
        select: false
    },
    passwordResetToken: {
        type: String,
        select: false
    },
    passwordResetTokenExpires: {
        type: Date,
        select: false
    },

    isProfileCompleted: {
        type: Boolean,
        default: false,
    },
    active: {
        type: Boolean,
        default: true,
        select: false
    },
    location: {
        type: {
            type: String,
            enum: ["Point"]
        },
        coordinates: {
            type: [Number], // Ein Array aus Zahlen [Längengrad, Breitengrad]
        }
    },
    locationExpires: {
        type: Date,
        select: false
    },
    isLive: {
        type: Boolean,
        default: false
    },
    locationDescription:{
       type: String
    }
})

userSchema.pre("save", async function(){
    // mit return, promise gilt als erfüllt
    if(!this.isModified("password")){
        return;
    }
    this.password = await bcrypt.hash(this.password, 12);
    this.passwordConfirm = undefined;
});

userSchema.pre("save", function(next){
    if(!this.isModified("password") || this.isNew){
        return;
    }
    this.passwordChangedAt = Date.now() - 1000;
})

userSchema.methods.comparePassword = function (candidatePassword, userPassword){
    return bcrypt.compare(candidatePassword, userPassword)

}

userSchema.methods.changePasswordAfter = function(JWT_Timestamp) {
    if (this.passwordChangedAt) {
        const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
        return JWT_Timestamp < changedTimestamp;
    }

    return false;
};

userSchema.methods.createForgotPassWordToken = function(){
    const resetToken = crypto.randomBytes(32).toString("hex");
    // passwordResetToken is the encrypted token saved in the database
    this.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    this.passwordResetTokenExpires = Date.now() + 10 * 60 * 1000;

    return resetToken;
}

userSchema.index({ location: '2dsphere' }, { sparse: true });


const User = mongoose.model("User", userSchema);

module.exports = User;