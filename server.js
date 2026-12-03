const mongoose = require("mongoose");
const dotenv = require("dotenv");
const http = require("http");


dotenv.config({path: "./config.env"});
const app = require("./app");


const server = http.createServer(app);



// MongoDB Database
const DB = process.env.DATABASE.replace("<db_password>", process.env.DATABASE_PASSWORD);
mongoose.connect(DB)
    .then((con)=>{
        console.log("✅ Datenbank erfolgreich verbunden")
    })
    .catch(err => {
        console.log("❌ Verbindung fehlgeschlagen", err.message, err)
    });


app.listen(3000, () => console.log('Server läuft auf Port 3000'));



process.on("uncaughtException", err=>{
    console.log(err.name, err.message);
    process.exit(1);
})

process.on("unhandledRejection", err=>{
    console.log(err.name, err.message);
    console.log("unhandled Rejection, server wird heruntergefahren");
    server.close(()=>{
        process.exit(1);
    })
} )