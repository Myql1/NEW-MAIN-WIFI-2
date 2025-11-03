const mongoose = require('mongoose');

const voucherSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  packageType: {
    type: String,
    required: true,
    enum: ['1hour', '1day', '1week', '1month']
  },
  status: {
    type: String,
    required: true,
    enum: ['active', 'used', 'expired', 'suspended'],
    default: 'active'
  },
  payment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    required: true
  },
  router: {
    type: String,
    required: true
  },
  usedAt: {
    type: Date,
    default: null
  },
  usedBy: {
    type: String,
    default: null
  },
  expiresAt: {
    type: Date,
    required: true
  },
  generatedBy: {
    type: String,
    required: true,
    default: 'system'
  }
}, {
  timestamps: true
});

// Index for efficient querying
voucherSchema.index({ code: 1 });
voucherSchema.index({ status: 1 });
voucherSchema.index({ expiresAt: 1 });
voucherSchema.index({ payment: 1 });

// Virtual for package details
voucherSchema.virtual('packageDetails').get(function() {
  const packages = {
    '1hour': { name: '1 Hour', duration: '1 hour', price: 1000 },
    '1day': { name: '1 Day', duration: '24 hours', price: 5000 },
    '1week': { name: '1 Week', duration: '7 days', price: 25000 },
    '1month': { name: '1 Month', duration: '30 days', price: 80000 }
  };
  return packages[this.packageType];
});

// Method to check if voucher is expired
voucherSchema.methods.isExpired = function() {
  return this.expiresAt < new Date();
};

// Method to mark voucher as used
voucherSchema.methods.markAsUsed = function(deviceId = null) {
  this.status = 'used';
  this.usedAt = new Date();
  this.usedBy = deviceId;
  return this.save();
};

// Static method to generate voucher code
voucherSchema.statics.generateCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'WFP-';
  
  // Generate first part (4 characters)
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  code += '-';
  
  // Generate second part (4 characters)
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return code;
};

// Pre-save middleware to check expiry
voucherSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'active' && this.isExpired()) {
    this.status = 'expired';
  }
  next();
});

module.exports = mongoose.model('Voucher', voucherSchema);