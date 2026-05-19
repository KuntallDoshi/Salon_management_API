const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, 'Branch name is required'], 
      unique: true, 
      trim: true 
    },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    latitude: { 
      type: Number, 
      min: [-90, 'Latitude must be between -90 and 90'], 
      max: [90, 'Latitude must be between -90 and 90'] 
    },
    longitude: { 
      type: Number, 
      min: [-180, 'Longitude must be between -180 and 180'], 
      max: [180, 'Longitude must be between -180 and 180'] 
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Branch', branchSchema);