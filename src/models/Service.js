const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  // 🚀 FIXED: Removed the enum array so ANY dynamic category is accepted!
  category: { 
    type: String, 
    required: true 
  },
  genderCategory: { 
    type: String, 
    enum: ['Male', 'Female', 'Unisex'], 
    required: true 
  },
  price: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  durationMinutes: { 
    type: Number, 
    default: 30 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  isArchived: { 
    type: Boolean, 
    default: false 
  }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);