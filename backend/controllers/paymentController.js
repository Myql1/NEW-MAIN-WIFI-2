const Payment = require('../models/Payment');
const Voucher = require('../models/Voucher');
const { initiateAirtelPayment, initiateMTNPayment, verifyPayment } = require('../utils/mobileMoney');
const { sendSMS } = require('../utils/sms');
const { generateQRCode } = require('../utils/qrGenerator');

// Process payment initiation
const processPayment = async (req, res) => {
  try {
    const { phoneNumber, packageType, paymentMethod, location = 'kampala-road' } = req.body;

    // Validate input
    if (!phoneNumber || !packageType || !paymentMethod) {
      return res.status(400).json({ 
        error: 'Missing required fields: phoneNumber, packageType, paymentMethod' 
      });
    }

    // Validate package type
    const packages = {
      '1day': 1000,
      '3days': 2500,
      '1week': 5000,
      '1month': 20000
    };

    if (!packages[packageType]) {
      return res.status(400).json({ error: 'Invalid package type' });
    }

    // Create payment record
    const payment = await Payment.create({
      phoneNumber,
      packageType,
      amount: packages[packageType],
      paymentMethod,
      location,
      status: 'pending'
    });

    // Initiate mobile money payment
    let paymentResult;
    if (paymentMethod === 'airtel') {
      paymentResult = await initiateAirtelPayment({
        phoneNumber,
        amount: packages[packageType],
        transactionId: payment.transactionId
      });
    } else if (paymentMethod === 'mtn') {
      paymentResult = await initiateMTNPayment({
        phoneNumber,
        amount: packages[packageType],
        transactionId: payment.transactionId
      });
    }

    if (paymentResult.success) {
      // Update payment with external transaction ID
      payment.externalTransactionId = paymentResult.transactionId;
      payment.paymentResponse = paymentResult.response;
      await payment.save();

      res.status(200).json({
        success: true,
        message: 'Payment initiated successfully',
        transactionId: payment.transactionId,
        externalTransactionId: paymentResult.transactionId,
        status: 'pending'
      });
    } else {
      payment.status = 'failed';
      payment.paymentResponse = paymentResult.response;
      await payment.save();

      res.status(400).json({
        success: false,
        error: 'Payment initiation failed',
        message: paymentResult.message
      });
    }

  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

// Verify payment status
const verifyPaymentStatus = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const payment = await Payment.findOne({ where: { transactionId } });
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Verify with mobile money provider
    const verificationResult = await verifyPayment({
      transactionId: payment.externalTransactionId,
      paymentMethod: payment.paymentMethod
    });

    if (verificationResult.success && verificationResult.status === 'successful') {
      // Payment successful - generate voucher
      const voucherCode = Voucher.generateCode();
      
      const voucher = new Voucher({
        code: voucherCode,
        packageType: payment.packageType,
        payment: payment._id,
        router: payment.location,
        expiresAt: payment.expiresAt
      });

      await voucher.save();

      // Update payment status
      payment.status = 'completed';
      payment.voucherCode = voucherCode;
      await payment.save();

      // Send SMS with voucher
      const smsResult = await sendSMS({
        to: payment.phoneNumber,
        message: `Your WiFi voucher: ${voucherCode}. Valid for ${voucher.packageDetails.duration}. Connect to WiFiPay_Guest and enter code.`
      });

      if (smsResult.success) {
        payment.smsDeliveryStatus = 'delivered';
      } else {
        payment.smsDeliveryStatus = 'failed';
      }
      await payment.save();

      // Generate QR code
      const qrCode = await generateQRCode(voucherCode);

      res.status(200).json({
        success: true,
        status: 'completed',
        voucherCode,
        qrCode,
        expiresAt: payment.expiresAt,
        smsStatus: payment.smsDeliveryStatus
      });

    } else {
      // Payment still pending or failed
      res.status(200).json({
        success: true,
        status: verificationResult.status || 'pending',
        message: verificationResult.message
      });
    }

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

// Get payment by ID
const getPayment = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const payment = await Payment.findOne({
      where: { transactionId },
      include: [{
        model: Voucher,
        as: 'voucher',
        attributes: ['code', 'status', 'expiresAt']
      }],
      attributes: { exclude: ['paymentResponse'] }
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.status(200).json({
      success: true,
      payment
    });

  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

// Get all payments with pagination
const getPayments = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      paymentMethod, 
      startDate, 
      endDate 
    } = req.query;

    const query = {};
    
    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const { rows: payments, count: total } = await Payment.findAndCountAll({
      where: query,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      attributes: { exclude: ['paymentResponse'] }
    });

    res.status(200).json({
      success: true,
      payments,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

// Get payment statistics
const getPaymentStats = async (req, res) => {
  try {
    const { period = 'today' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'today':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        };
        break;
      case 'week':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case 'month':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          }
        };
        break;
    }

    const [
      totalPayments,
      successfulPayments,
      totalRevenue,
      methodStats
    ] = await Promise.all([
      Payment.count({ where: dateFilter }),
      Payment.count({ where: { ...dateFilter, status: 'completed' } }),
      Payment.sum('amount', { where: { ...dateFilter, status: 'completed' } }),
      Payment.findAll({
        where: dateFilter,
        attributes: [
          'paymentMethod',
          [Payment.sequelize.fn('COUNT', Payment.sequelize.col('id')), 'count'],
          [Payment.sequelize.fn('SUM', Payment.sequelize.col('amount')), 'total']
        ],
        group: ['paymentMethod']
      })
    ]);

    const successRate = totalPayments > 0 ? (successfulPayments / totalPayments * 100).toFixed(2) : 0;

    res.status(200).json({
      success: true,
      stats: {
        totalPayments,
        successfulPayments,
        totalRevenue: totalRevenue[0]?.total || 0,
        successRate: parseFloat(successRate),
        methodStats
      }
    });

  } catch (error) {
    console.error('Payment stats error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

// Webhook handler for payment notifications
const paymentWebhook = async (req, res) => {
  try {
    const { transactionId, status, message } = req.body;

    // Verify webhook signature here if applicable
    
    const payment = await Payment.findOne({ where: { externalTransactionId: transactionId } });
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (status === 'successful') {
      // Payment completed - this will trigger voucher generation in the verification endpoint
      payment.status = 'completed';
    } else if (status === 'failed') {
      payment.status = 'failed';
    }

    payment.paymentResponse = {
      ...payment.paymentResponse,
      webhook: req.body
    };

    await payment.save();

    res.status(200).json({ success: true });

  } catch (error) {
    console.error('Payment webhook error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
};

module.exports = {
  processPayment,
  verifyPaymentStatus,
  getPayment,
  getPayments,
  getPaymentStats,
  paymentWebhook
};