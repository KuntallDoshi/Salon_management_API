const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  const transporter = nodemailer.createTransport({
    service: 'Gmail', // Or your specific email service
    auth: {
      user: process.env.EMAIL_USER, 
      pass: process.env.EMAIL_PASS, 
    },
  });

  const mailOptions = {
    from: `"Herik Family Salon" <${process.env.EMAIL_USER}>`,
    to: options.email,
    subject: options.subject,
    
    // 🚀 THE FIX: We tell Nodemailer to use HTML if it exists. 
    // If not, it falls back to normal text. This prevents blank emails!
    html: options.html, 
    text: options.message, 
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email successfully sent to ${options.email}`);
  } catch (error) {
    console.error('❌ Error sending email:', error);
    throw error; // Pass the error so the controller knows it failed
  }
};

module.exports = sendEmail;