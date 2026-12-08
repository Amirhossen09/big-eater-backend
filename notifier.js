require('dotenv').config();
const { Resend } = require('resend');
const axios = require('axios');

// تنظیم Resend با API Key
const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789');

// ۱. تابع ارسال ایمیل با Resend (HTTP API به جای SMTP)
async function sendEmail(to, subject, text) {
    try {
        const data = await resend.emails.send({
            from: 'onboarding@resend.dev', // برای تست، از این آدرس استفاده کن
            to: [to],
            subject: subject,
            text: text
        });
        console.log("✅ ایمیل با Resend ارسال شد:", data);
    } catch (error) {
        console.error("❌ خطا در ارسال ایمیل با Resend:", error);
    }
}

// ۲. تابع ارسال پیامک (همان کد قبلی)
async function sendSMS(receptor, message) {
    try {
        const url = `https://api.kavenegar.com/v1/${process.env.KAVENEGAR_API_KEY}/sms/send.json`;
        const response = await axios.get(url, { params: { receptor: receptor, message: message } });
        console.log("✅ پیامک ارسال شد:", response.data);
    } catch (error) {
        console.error("❌ خطا در ارسال پیامک:", error.response ? error.response.data : error.message);
    }
}

module.exports = { sendEmail, sendSMS };