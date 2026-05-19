const mongoose = require('mongoose');

// This tracks individual breaks/trips throughout the day
const sessionSchema = new mongoose.Schema({
  clockInAt: { type: Date, required: true },
  clockInLat: { type: Number },
  clockInLng: { type: Number },
  clockOutAt: { type: Date },
  clockOutLat: { type: Number },
  clockOutLng: { type: Number },
  sessionMinutes: { type: Number, default: 0 } // Minutes for this specific trip
});

const attendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  
  // 🚀 NEW: A list of every single time they entered and left today!
  sessions: [sessionSchema],
  
  // The grand total of all sessionMinutes combined
  totalMinutes: { type: Number, default: 0 },
  status: { type: String, enum: ['present', 'half_day', 'absent'], default: 'present' },
  
  manuallyUpdated: { type: Boolean, default: false },
  adminNote: { type: String }
}, { timestamps: true });

// This ensures only ONE document per user per day (prevents the E11000 error)
attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);