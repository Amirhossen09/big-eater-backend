require('dotenv').config();

const nodemailer = require('nodemailer');
const axios = require('axios');

// تنظیمات ارسال ایمیل
const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// تابع ارسال ایمیل
async function sendEmail(to, subject, text) {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: to,
            subject: subject,
            text: text
        };

        const info = await transporter.sendMail(mailOptions);

        console.log("ایمیل با موفقیت ارسال شد:", info.response);

    } catch (error) {
        console.error("خطا در ارسال ایمیل:", error.message);
        throw error;
    }
}

// تابع ارسال پیامک با کاوه نگار
async function sendSMS(receptor, message) {
    try {
       const url = "https://api.kavenegar.com/v1/" + process.env.KAVENEGAR_API_KEY + "/sms/send.json"; 

        const params = {
            receptor: receptor,
            message: message
        };

        const response = await axios.get(url, { params });

        console.log("پیامک با موفقیت ارسال شد:", response.data);

    } catch (error) {
        console.error(
            "خطا در ارسال پیامک:",
            error.response ? error.response.data : error.message
        );

        throw error;
    }
}

// خروجی توابع
module.exports = {
    sendEmail,
    sendSMS
};