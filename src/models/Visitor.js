const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  totalVisits: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Visitor', visitorSchema);