const express = require('express');
const router = express.Router();
const {
  processPayment,
  verifyPaymentStatus,
  getPayment,
  getPayments,
  getPaymentStats,
  paymentWebhook
} = require('../controllers/paymentController');

// Payment routes
router.post('/process', processPayment);
router.get('/verify/:transactionId', verifyPaymentStatus);
router.get('/:transactionId', getPayment);
router.get('/', getPayments);
router.get('/stats/analytics', getPaymentStats);
router.post('/webhook', paymentWebhook);

module.exports = router;