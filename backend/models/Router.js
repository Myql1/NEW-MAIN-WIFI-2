const mongoose = require('mongoose');

const routerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  ipAddress: {
    type: String,
    required: true,
    unique: true
  },
  model: {
    type: String,
    required: true,
    enum: ['tplink-omada', 'mikrotik', 'ubiquiti', 'cisco']
  },
  status: {
    type: String,
    required: true,
    enum: ['online', 'offline', 'maintenance'],
    default: 'online'
  },
  apiCredentials: {
    username: String,
    password: String,
    token: String,
    refreshToken: String
  },
  settings: {
    ssid: {
      type: String,
      default: 'WiFiPay_Guest'
    },
    bandwidthLimit: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    maxClients: {
      type: Number,
      default: 100
    },
    voucherValidity: {
      type: Number,
      default: 480 // minutes (8 hours)
    }
  },
  statistics: {
    totalClients: {
      type: Number,
      default: 0
    },
    activeClients: {
      type: Number,
      default: 0
    },
    totalDataUsage: {
      type: Number,
      default: 0 // in MB
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient querying
routerSchema.index({ ipAddress: 1 });
routerSchema.index({ status: 1 });
routerSchema.index({ isActive: 1 });

// Method to update statistics
routerSchema.methods.updateStatistics = function(stats) {
  this.statistics = {
    ...this.statistics,
    ...stats,
    lastUpdated: new Date()
  };
  return this.save();
};

// Method to check if router is online
routerSchema.methods.isOnline = function() {
  const timeSinceLastUpdate = Date.now() - this.statistics.lastUpdated.getTime();
  const fiveMinutes = 5 * 60 * 1000;
  return timeSinceLastUpdate < fiveMinutes && this.status === 'online';
};

// Virtual for connection URL
routerSchema.virtual('apiUrl').get(function() {
  return `https://${this.ipAddress}:8043/api/v1`;
});

module.exports = mongoose.model('Router', routerSchema);