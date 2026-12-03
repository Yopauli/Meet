const express = require("express");
const morgan = require("morgan");
const AppError = require("./utils/appError");
const globalErrorhandler = require("./controllers/errorController");
const cookieParser = require('cookie-parser');
const cors = require("cors");


const userRouter = require("./routes/userRoutes");
const proximityRouter = require("./routes/proximityRoutes");
const pushRouter = require("./routes/pushRoutes");

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));


app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());


app.use("/api/v1/meet/users", userRouter);
app.use("/api/v1/meet/location", proximityRouter);
app.use("/api/v1/meet/push", pushRouter);
app.all("/{*splat}", (req, res, next) =>{
    next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
})

app.use(globalErrorhandler);


module.exports = app;