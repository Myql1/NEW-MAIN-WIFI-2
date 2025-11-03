const express = require('express');
const router = express.Router();
const { 
  sendSMS, 
  sendBulkSMS, 
  getSMSDeliveryStatus,
  sendVoucherSMS,
  sendPaymentConfirmationSMS 
} = require('../utils/sms');

// Send single SMS
router.post('/send', async (req, res) => {
  try {
    const { to, message, from } = req.body;

    if (!to || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: to, message' 
      });
    }

    const result = await sendSMS({ to, message, from });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'SMS sent successfully',
        data: {
          messageId: result.messageId,
          status: result.status,
          cost: result.cost
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        details: result.error
      });
    }

  } catch (error) {
    console.error('Send SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Send bulk SMS
router.post('/send-bulk', async (req, res) => {
  try {
    const { recipients, message, from } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ 
        error: 'Recipients must be a non-empty array' 
      });
    }

    const result = await sendBulkSMS({ recipients, message, from });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Bulk SMS sent successfully',
        data: {
          recipients: result.recipients
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        details: result.error
      });
    }

  } catch (error) {
    console.error('Send bulk SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get SMS delivery status
router.get('/delivery-status/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;

    if (!messageId) {
      return res.status(400).json({ 
        error: 'Message ID is required' 
      });
    }

    const result = await getSMSDeliveryStatus(messageId);

    if (result.success) {
      res.status(200).json({
        success: true,
        data: {
          messageId: result.messageId,
          status: result.status,
          deliveryTime: result.deliveryTime,
          cost: result.cost
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Get delivery status error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Send voucher SMS
router.post('/send-voucher', async (req, res) => {
  try {
    const { phoneNumber, voucherCode, packageType, expiryDate } = req.body;

    if (!phoneNumber || !voucherCode || !packageType || !expiryDate) {
      return res.status(400).json({ 
        error: 'Missing required fields: phoneNumber, voucherCode, packageType, expiryDate' 
      });
    }

    const result = await sendVoucherSMS({
      phoneNumber,
      voucherCode,
      packageType,
      expiryDate
    });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Voucher SMS sent successfully',
        data: {
          messageId: result.messageId,
          status: result.status,
          cost: result.cost
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        details: result.error
      });
    }

  } catch (error) {
    console.error('Send voucher SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Send payment confirmation SMS
router.post('/send-payment-confirmation', async (req, res) => {
  try {
    const { phoneNumber, amount, transactionId, status } = req.body;

    if (!phoneNumber || !amount || !transactionId || !status) {
      return res.status(400).json({ 
        error: 'Missing required fields: phoneNumber, amount, transactionId, status' 
      });
    }

    const result = await sendPaymentConfirmationSMS({
      phoneNumber,
      amount,
      transactionId,
      status
    });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Payment confirmation SMS sent successfully',
        data: {
          messageId: result.messageId,
          status: result.status,
          cost: result.cost
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        details: result.error
      });
    }

  } catch (error) {
    console.error('Send payment confirmation SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Resend SMS (for failed deliveries)
router.post('/resend', async (req, res) => {
  try {
    const { originalMessageId, to, message, from } = req.body;

    if (!originalMessageId || !to || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: originalMessageId, to, message' 
      });
    }

    // First check the original message status
    const statusResult = await getSMSDeliveryStatus(originalMessageId);
    
    if (statusResult.success && statusResult.status === 'delivered') {
      return res.status(400).json({
        error: 'Original message was already delivered',
        message: 'Message has been delivered successfully'
      });
    }

    // Send new message
    const sendResult = await sendSMS({ to, message, from });

    if (sendResult.success) {
      res.status(200).json({
        success: true,
        message: 'SMS resent successfully',
        data: {
          newMessageId: sendResult.messageId,
          status: sendResult.status,
          cost: sendResult.cost
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: sendResult.message,
        details: sendResult.error
      });
    }

  } catch (error) {
    console.error('Resend SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// SMS webhook handler
router.post('/webhook', async (req, res) => {
  try {
    const { messageId, status, timestamp } = req.body;

    // Verify webhook signature if applicable
    // Update message status in database if needed
    
    console.log('SMS Webhook received:', {
      messageId,
      status,
      timestamp
    });

    // Here you would typically update your database
    // with the delivery status of the message

    res.status(200).json({ 
      success: true,
      message: 'Webhook processed successfully' 
    });

  } catch (error) {
    console.error('SMS webhook error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

module.exports = router;