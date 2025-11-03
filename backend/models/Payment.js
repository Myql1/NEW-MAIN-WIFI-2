const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../server'); // We'll need to export sequelize from server.js

class Payment extends Model {
  static associate(models) {
    // Define associations here if needed
  }

  // Method to calculate expiry date
  calculateExpiry() {
    const durations = {
      '1day': 24 * 60 * 60 * 1000, // 1 day
      '3days': 3 * 24 * 60 * 60 * 1000, // 3 days
      '1week': 7 * 24 * 60 * 60 * 1000, // 1 week
      '1month': 30 * 24 * 60 * 60 * 1000 // 30 days
    };

    return new Date(Date.now() + durations[this.packageType]);
  }

  // Virtual for package details
  get packageDetails() {
    const packages = {
      '1day': { name: '1 Day', duration: '24 hours', price: 1000 },
      '3days': { name: '3 Days', duration: '72 hours', price: 2500 },
      '1week': { name: '1 Week', duration: '7 days', price: 5000 },
      '1month': { name: '1 Month', duration: '30 days', price: 20000 }
    };
    return packages[this.packageType];
  }
}

Payment.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  transactionId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    defaultValue: () => 'WFP' + Date.now()
  },
  phoneNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  packageType: {
    type: DataTypes.ENUM('1day', '3days', '1week', '1month'),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  paymentMethod: {
    type: DataTypes.ENUM('airtel', 'mtn'),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'completed', 'failed', 'refunded'),
    allowNull: false,
    defaultValue: 'pending'
  },
  voucherCode: {
    type: DataTypes.STRING,
    allowNull: true
  },
  externalTransactionId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  paymentResponse: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  smsDeliveryStatus: {
    type: DataTypes.ENUM('pending', 'delivered', 'failed'),
    defaultValue: 'pending'
  },
  location: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'kampala-road'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false
  }
}, {
  sequelize,
  modelName: 'Payment',
  tableName: 'payments',
  timestamps: true,
  indexes: [
    { fields: ['transactionId'] },
    { fields: ['phoneNumber'] },
    { fields: ['status'] },
    { fields: ['createdAt'] }
  ],
  hooks: {
    beforeCreate: (payment) => {
      if (!payment.expiresAt) {
        payment.expiresAt = payment.calculateExpiry();
      }
    }
  }
});

module.exports = Payment;