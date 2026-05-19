const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema({
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  visitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', required: true },
  
  // 🚀 FIXED: Changed from single ObjectId to an Array of ObjectIds
  services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true }],
  
  assignedStaffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  status: { 
    type: String, 
    enum: ['waiting', 'in_progress', 'completed', 'cancelled'], 
    default: 'in_progress' 
  },
  paymentMethod: { type: String, default: null },
  finalPrice: { type: Number, default: null }, 
  discountPercent: { type: Number, default: 0 },
  
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date, default: null },
  isDeleted: { type: Boolean, default: false },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Visit', visitSchema);