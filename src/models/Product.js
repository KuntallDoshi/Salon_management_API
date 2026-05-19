const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
brand: { type: String, required: true }, // 🚀 Removed Enum! Now it's dynamic
  category: { type: String, required: true },
 unit: { type: String, required: true },
  purchasePrice: { type: Number, required: true, min: 0 },
  sellingPrice: { type: Number, default: 0, min: 0 },
  lowStockThreshold: { type: Number, default: 10 },
  hasExpiry: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ name: 'text', brand: 'text' });

module.exports = mongoose.model('Product', productSchema);