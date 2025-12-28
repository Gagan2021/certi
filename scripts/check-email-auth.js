const nodemailer = require('nodemailer');

// Hostinger Settings
const config = {
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    auth: {
        user: "admin@phantomcorex.space",
        pass: 'Hola@fsdgfhjgh56'
    }
};

async function check() {
    console.log('Testing SMTP Connection (Hostinger)...');
    console.log(`Host: ${config.host}`);
    console.log(`User: ${config.auth.user}`);

    const transporter = nodemailer.createTransport(config);

    try {
        await transporter.verify();
        console.log('✅ SUCCESS! Connection established.');
        console.log('Credentials are valid.');
    } catch (err) {
        console.error('❌ FAILED.');
        console.error(err.message);
    }
}

check();
