const nodemailer = require("nodemailer");
const pug = require("pug");
const htmlToText = require("html-to-text");
const crypto = require("crypto");
const { Resend } = require("resend");

module.exports = class Email{
    constructor(user, url) {
        this.from = `Yaron <${process.env.EMAIL_FROM}>`;
        this.to = user.email;
        // user.name ist noch nicht defined, da im anmeldeprozess nicht hinterlegt bisher
        // this.firstname = user.name.split(" ")[0];
        this.url = url;
    }

    newTransporter(){
        return nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: process.env.EMAIL_PORT,
            auth: {
                user: process.env.EMAIL_USERNAME,
                pass: process.env.EMAIL_PASSWORD
            }
        })
    }

    async send(template, subject, data = {}){
        const html = pug.renderFile(`view/email/${template}.pug`, {
            data,
            url: this.url,

        });

        if(process.env.NODE_ENV === "production"){
            // Send Email grid

            const resend = new Resend(process.env.EMAIL_RESEND_API_KEY);


            await resend.emails.send({
                from: 'onboarding@resend.dev',
                to: 'yaronp764@gmail.com',
                subject,
                html
            });
        }

        const mailOptions = {
            from: this.from,
            to: this.to,
            html,
            subject,
            // text: htmlToText.fromString(html)
        }

        await this.newTransporter().sendMail(mailOptions);
    }

    async sendWelcome(){
        const luckyNumber = crypto.randomInt(100000, 1000000);
        await this.send("welcome", "Welcome to the Meet community!",{luckyNumber});
    }
    async sendForgotPassword(){
        await this.send("passwordReset", "Your PasswordResetToken valid for 10 minutes")
    }
}