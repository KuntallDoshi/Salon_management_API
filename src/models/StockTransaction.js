const mongoose = require('mongoose');

const stockTransactionSchema = new mongoose.Schema({
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['stock_in', 'manual_use', 'adjustment', 'expired', 'transfer_out', 'transfer_in'], 
    required: true 
  },
  quantity: { type: Number, required: true }, // Positive or Negative
  stockAfter: { type: Number, required: true },
  purchasePrice: { type: Number, default: null },
  expiryDate: { type: Date, default: null },
  note: { type: String, default: null },
  transferBranchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
}, { timestamps: true });

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);