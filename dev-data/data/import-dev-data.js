const mongoose = require("mongoose");
const fs = require("fs");
const User = require("../../models/userModel");
const dotenv = require("dotenv");
dotenv.config({ path: './config.env' });

const DB = process.env.DATABASE.replace("<db_password>", process.env.DATABASE_PASSWORD);

mongoose.connect(DB)
    .then((con)=>{
        console.log("✅ Datenbank erfolgreich verbunden")
    })
    .catch(err => {
        console.log("❌ Verbindung fehlgeschlagen", err.message, err)
    });

//const users = JSON.parse(fs.readFileSync(`${__dirname}/dev-data/data/users.json`, "utf8"));
const users = JSON.parse(fs.readFileSync(`${__dirname}/users.json`, 'utf-8'));

const importData = async ()=>{
    // warum nicht insertMany
    try {
        await User.create(users, {validateBeforeSave: false});
        process.exit(1);
    }catch(err){
        console.log(err);
        process.exit(1);
    }
    process.exit(1);
}

const deleteData = async ()=>{
    try{
        await User.deleteMany({});
        process.exit(1);
    }catch(err){
        console.log(err);
        process.exit(1);
    }
    process.exit(1);
}

if (process.argv[2]=== "--import"){
    importData();

}

else if (process.argv[2]=== "--delete"){
    deleteData();
}



