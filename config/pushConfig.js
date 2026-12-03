const webpush = require("web-push");

webpush.setVapidDetails(
        "http://127.0.0.1:3000",
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY,
);


module.exports = webpush;