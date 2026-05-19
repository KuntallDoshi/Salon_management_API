const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false, // 🔒 Prevents password leaks
    },
    role: {
      type: String,
      enum: ['ADMIN', 'MANAGER', 'STAFF'], // Matches your RoleEnum exactly
      default: 'STAFF',
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch ID is required'], // Made required based on your DTO
    },
    isActive: { type: Boolean, default: true },
    
    // Role-Based Access Control (Frontend)
    accessibleRoutes: { type: [String], default: [] },

    // Password Reset
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
    salary: { 
    type: Number, 
    default: 0 
  },
  loan: {
    principalAmount: { type: Number, default: 0 }, // The total loan originally given
    remainingAmount: { type: Number, default: 0 }, // How much is left to pay
    dateTaken: { type: Date, default: null },
    status: { type: String, enum: ['NONE', 'ACTIVE', 'CLEARED'], default: 'NONE' },
    trustScore: { type: Number, default: 750 }, // CIBIL-style score (300 - 900)
    repayments: [
      {
        amount: { type: Number, required: true },
        date: { type: Date, default: Date.now },
        note: { type: String }
      }
    ]
  },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);