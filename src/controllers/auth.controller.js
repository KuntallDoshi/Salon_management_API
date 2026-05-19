const User = require('../models/User'); // Ensure you have this Mongoose model created
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/email');
const SALT_ROUNDS = 12; //
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; 
// ─── 1. REGISTER (Send Welcome Email) ───
// ─── 1. REGISTER (Send Welcome Email) ───
exports.register = async (req, res) => {
  try {
    // 🚀 THE FIX: Explicitly extract salary and loanAmount from req.body right here!
    const { 
      name, email, password, role, phone, address, branchId, 
      accessibleScreens, accessibleRoutes, salary, loanAmount 
    } = req.body;

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) return res.status(400).json({ success: false, message: 'Email is already registered' });

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    const routesToSave = accessibleRoutes || accessibleScreens || ['Dashboard'];

    // 🚀 THE FIX: Parse the strings into Numbers, default to 0 if empty
    const parsedSalary = Number(salary) || 0;
    const parsedLoan = Number(loanAmount) || 0;

    const user = await User.create({
      name, 
      email, 
      password: hashedPassword, 
      role: role ? role.toUpperCase() : 'STAFF', 
      phone, 
      address, 
      branchId,
      accessibleRoutes: routesToSave,
      isActive: true,
      
      // 🚀 THE FIX: Insert the correctly parsed numbers into the Database!
      salary: parsedSalary,
      loan: {
        principalAmount: parsedLoan,
        remainingAmount: parsedLoan,
        dateTaken: parsedLoan > 0 ? new Date() : null,
        status: parsedLoan > 0 ? 'ACTIVE' : 'NONE',
        trustScore: 750,
        repayments: []
      }
    });

    // 🚀 Send Welcome Email with Credentials
   // 🚀 Send Welcome Email with Credentials and Login Link
    try {
      // 🚀 The new Admin URL and Public Logo URL
      const loginUrl = 'https://admin.herikfamilysalon.com'; 
      // Make sure your logo is uploaded to this exact public path on your Plesk server!
      const logoUrl = 'https://admin.herikfamilysalon.com/assets/herik_logo.png'; 

      const htmlTemplate = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border: 1px solid #eaeaea;">
          
          <div style="background-color: #1E1E1E; padding: 30px 20px; text-align: center; border-bottom: 4px solid #E8CBB3;">
            <img src="${logoUrl}" alt="Herik Family Salon" style="max-height: 80px; margin-bottom: 10px;" onerror="this.style.display='none'">
            <h1 style="color: #ffffff; letter-spacing: 3px; margin: 0; font-size: 24px;">HERIK SALON</h1>
          </div>
          
          <div style="padding: 40px 30px; color: #333333; line-height: 1.6;">
            <h2 style="color: #2979A3; margin-top: 0;">Welcome to the Team, ${name}! 🎉</h2>
            <p style="font-size: 15px; color: #555555;">Your staff account has been successfully created. You can now log into the Herik Family Salon portal to view your schedule, track your attendance, and manage your visits.</p>
            
            <div style="background-color: #f4f7f9; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #2979A3;">
              <p style="margin: 0 0 10px 0; font-size: 14px; color: #777777; text-transform: uppercase; letter-spacing: 1px;"><strong>Your Login Credentials</strong></p>
              <p style="margin: 0 0 8px 0; font-size: 16px;"><strong>Email:</strong> ${email}</p>
              <p style="margin: 0; font-size: 16px;"><strong>Password:</strong> ${password}</p>
            </div>
            
            <div style="text-align: center; margin: 40px 0;">
              <a href="${loginUrl}" style="background-color: #2979A3; color: #ffffff; padding: 14px 35px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px rgba(41, 121, 163, 0.3);">Access Admin Portal</a>
            </div>
            
            <p style="font-size: 13px; color: #888888; text-align: center;">For your security, we strongly recommend changing your password immediately after your first login.</p>
          </div>
          
          <div style="background-color: #f9f9f9; text-align: center; padding: 20px; border-top: 1px solid #eeeeee; color: #999999; font-size: 12px;">
            <p style="margin: 0 0 5px 0;">© ${new Date().getFullYear()} Herik Family Salon. All rights reserved.</p>
            <p style="margin: 0;">Nikol Gam Rd, Ahmedabad, Gujarat, India</p>
          </div>
        </div>
      `;
      
      const sendEmail = require('../utils/email'); 
      await sendEmail({ 
        email: user.email, 
        subject: 'Welcome to Herik Family Salon - Your Login Credentials', 
        html: htmlTemplate 
      });
    } catch (emailError) {
      console.error('Email failed to send, but user was created:', emailError);
    }

    const safeUser = user.toObject();
    delete safeUser.password;
    res.status(201).json({ success: true, message: 'User registered & email sent', data: safeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── LOGIN ────────────────────────────────────────────────────────────────
// ─── LOGIN ────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find the user
    // 🚀 THE FIX: explicitly add .select('+password') so bcrypt can read it!
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid email or password.' });
    }

    // 2. 🔒 SECURITY CHECK: Block if inactive
    if (user.isActive === false) {
      return res.status(403).json({ 
        success: false, 
        message: 'Your account has been deactivated. Please contact the Admin.' 
      });
    }

    // 3. Bulletproof password check
    const isMatch = await bcrypt.compare(password, user.password); 
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid email or password.' });
    }

    // 4. Generate Token
    const token = jwt.sign(
      { id: user._id, role: user.role, branchId: user.branchId },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // 5. Send Success
    res.status(200).json({
      success: true,
      data: {
        accessToken: token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          branchId: user.branchId,
          accessibleRoutes: user.accessibleRoutes,
          salary: user.salary,
          loan: user.loan
        }
      }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'Backend Server Error: ' + error.message });
  }
};

// ─── 2. FORGOT PASSWORD (Send 6-Digit OTP) ───
// ─── 2. FORGOT PASSWORD (Send 6-Digit OTP) ───
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Clean the email (lowercase, remove invisible spaces)
    const cleanEmail = email.trim().toLowerCase();
    
    // 2. Search the database
    const user = await User.findOne({ email: cleanEmail });

    // 🚀 THE FIX: EXPLICITLY REJECT UNKNOWN EMAILS
    if (!user) {
      console.log(`[Failed] Password reset attempted for unknown email: ${cleanEmail}`);
      return res.status(404).json({ 
        success: false, 
        message: 'No account found with this email address.' 
      });
    }

    // 3. Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetPasswordToken = otp;
    // OTP expires in 15 minutes
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); 
    await user.save();

    // 4. Send the OTP via Email
   // 4. Send the OTP via Email
    try {
      const sendEmail = require('../utils/email'); 
      
      // 🚀 The Public Logo URL
      const logoUrl = 'https://admin.herikfamilysalon.com/assets/herik_logo.png'; 

      const htmlTemplate = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border: 1px solid #eaeaea;">
          
          <div style="background-color: #1E1E1E; padding: 30px 20px; text-align: center; border-bottom: 4px solid #E8CBB3;">
            <img src="${logoUrl}" alt="Herik Family Salon" style="max-height: 80px; margin-bottom: 10px;" onerror="this.style.display='none'">
            <h1 style="color: #ffffff; letter-spacing: 3px; margin: 0; font-size: 24px;">HERIK SALON</h1>
          </div>
          
          <div style="padding: 40px 30px; color: #333333; line-height: 1.6;">
            <h2 style="color: #2979A3; margin-top: 0; text-align: center;">Password Reset Request 🔒</h2>
            <p style="font-size: 15px; color: #555555;">Hello <strong>${user.name}</strong>,</p>
            <p style="font-size: 15px; color: #555555;">We received a request to reset the password for your Herik Family Salon account. Use the secure verification code below to proceed.</p>
            
            <div style="text-align: center; margin: 35px 0;">
              <div style="background-color: #f4f7f9; display: inline-block; padding: 20px 40px; border: 2px dashed #2979A3; border-radius: 12px;">
                <span style="color: #2979A3; font-size: 38px; font-weight: bold; letter-spacing: 12px;">${otp}</span>
              </div>
            </div>
            
            <p style="font-size: 14px; color: #D32F2F; text-align: center; font-weight: bold; background-color: #FFEBEE; padding: 10px; border-radius: 6px;">
              ⏳ This code expires in 15 minutes.
            </p>
            
            <p style="font-size: 13px; color: #888888; margin-top: 30px; text-align: center;">If you did not request this password reset, please ignore this email or contact the salon administrator immediately to secure your account.</p>
          </div>
          
          <div style="background-color: #f9f9f9; text-align: center; padding: 20px; border-top: 1px solid #eeeeee; color: #999999; font-size: 12px;">
            <p style="margin: 0 0 5px 0;">© ${new Date().getFullYear()} Herik Family Salon. All rights reserved.</p>
          </div>
        </div>
      `;
      
      await sendEmail({ 
        email: user.email, 
        subject: 'Herik Family Salon - Password Reset Code', 
        html: htmlTemplate 
      });
      
      console.log(`[Success] OTP HTML sent to ${user.email}`);
    } catch (emailError) {
      console.error("Nodemailer Error:", emailError);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to send email. Check your Nodemailer config in .env' 
      });
    }
    // 5. Tell Flutter it worked!
    res.status(200).json({ success: true, message: 'OTP sent successfully!' });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};// ─── 2. FORGOT PASSWORD (Send 6-Digit OTP) ───
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Clean the email (lowercase, remove invisible spaces)
    const cleanEmail = email.trim().toLowerCase();
    
    // 2. Search the database
    const user = await User.findOne({ email: cleanEmail });

    // 🚀 THE FIX: EXPLICITLY REJECT UNKNOWN EMAILS
    if (!user) {
      console.log(`[Failed] Password reset attempted for unknown email: ${cleanEmail}`);
      return res.status(404).json({ 
        success: false, 
        message: 'No account found with this email address.' 
      });
    }

    // 3. Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetPasswordToken = otp;
    // OTP expires in 15 minutes
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); 
    await user.save();

    // 4. Send the OTP via Email
    try {
      // Make sure const sendEmail = require('../utils/email'); is at the top of your file!
      const sendEmail = require('../utils/email'); 
      
      const message = `Hello ${user.name},\n\nYou requested a password reset. Your 6-digit Verification Code is:\n\n${otp}\n\nThis code is valid for 15 minutes. If you did not request this, please ignore this email.`;
      
      await sendEmail({ email: user.email, subject: 'Your Password Reset OTP', message });
      
      console.log(`[Success] OTP sent to ${user.email}`);
    } catch (emailError) {
      console.error("Nodemailer Error:", emailError);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to send email. Check your Nodemailer config in .env' 
      });
    }

    // 5. Tell Flutter it worked!
    res.status(200).json({ success: true, message: 'OTP sent successfully!' });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body; // token is the 6-digit OTP

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ success: false, message: 'OTP is invalid or has expired' });

    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── UPDATE PASSWORD (Logged In Users) ────────────────────────────────────
exports.updatePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user._id; // Extracted from the protect middleware

    if (oldPassword === newPassword) {
      return res.status(400).json({ success: false, message: 'New password must be different from current password' }); //
    }

    // Find user and explicitly select password
    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Verify old password
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' }); //
    }

    // Hash and save new password
    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully', data: null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};