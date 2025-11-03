const axios = require('axios');

// Africa's Talking SMS Integration
const sendSMS = async ({ to, message, from = null }) => {
  try {
    const username = process.env.AFRICASTALKING_USERNAME;
    const apiKey = process.env.AFRICASTALKING_API_KEY;
    const senderId = from || process.env.AFRICASTALKING_FROM || 'WiFiPay';

    if (!username || !apiKey) {
      return {
        success: false,
        message: 'Africa\'s Talking credentials not configured'
      };
    }

    // Format phone number (remove + if present)
    const formattedNumber = to.startsWith('+') ? to.substring(1) : to;

    const response = await axios.post('https://api.africastalking.com/version1/messaging', {
      username: username,
      to: formattedNumber,
      message: message,
      from: senderId
    }, {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'apiKey': apiKey
      }
    });

    const data = response.data;
    
    if (response.status === 201 && data.SMSMessageData) {
      const recipients = data.SMSMessageData.Recipients;
      
      if (recipients && recipients.length > 0) {
        const recipient = recipients[0];
        
        return {
          success: true,
          messageId: recipient.messageId,
          status: recipient.status,
          cost: recipient.cost,
          message: 'SMS sent successfully'
        };
      } else {
        return {
          success: false,
          message: 'No recipients found in response'
        };
      }
    } else {
      return {
        success: false,
        message: data.SMSMessageData?.message || 'SMS sending failed'
      };
    }

  } catch (error) {
    console.error('SMS sending error:', error);
    
    // Handle specific error cases
    if (error.response) {
      const errorData = error.response.data;
      
      if (errorData.SMSMessageData && errorData.SMSMessageData.Recipients) {
        const failedRecipient = errorData.SMSMessageData.Recipients[0];
        return {
          success: false,
          message: failedRecipient.status || 'SMS sending failed',
          error: errorData
        };
      }
    }
    
    return {
      success: false,
      message: error.message || 'SMS sending failed',
      error: error.response?.data || error.message
    };
  }
};

// Send bulk SMS
const sendBulkSMS = async ({ recipients, message, from = null }) => {
  try {
    const username = process.env.AFRICASTALKING_USERNAME;
    const apiKey = process.env.AFRICASTALKING_API_KEY;
    const senderId = from || process.env.AFRICASTALKING_FROM || 'WiFiPay';

    if (!username || !apiKey) {
      return {
        success: false,
        message: 'Africa\'s Talking credentials not configured'
      };
    }

    // Format recipients
    const formattedRecipients = recipients.map(recipient => ({
      phoneNumber: recipient.phoneNumber.startsWith('+') ? 
                   recipient.phoneNumber.substring(1) : recipient.phoneNumber,
      message: recipient.message || message,
      custom: recipient.custom || null
    }));

    const response = await axios.post('https://api.africastalking.com/version1/messaging', {
      username: username,
      to: formattedRecipients.map(r => r.phoneNumber).join(','),
      message: message,
      from: senderId,
      bulkSMSMode: 1
    }, {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'apiKey': apiKey
      }
    });

    const data = response.data;
    
    if (response.status === 201 && data.SMSMessageData) {
      const recipients = data.SMSMessageData.Recipients;
      
      return {
        success: true,
        recipients: recipients.map(recipient => ({
          phoneNumber: recipient.number,
          messageId: recipient.messageId,
          status: recipient.status,
          cost: recipient.cost
        })),
        message: 'Bulk SMS sent successfully'
      };
    } else {
      return {
        success: false,
        message: data.SMSMessageData?.message || 'Bulk SMS sending failed'
      };
    }

  } catch (error) {
    console.error('Bulk SMS sending error:', error);
    return {
      success: false,
      message: error.message || 'Bulk SMS sending failed',
      error: error.response?.data || error.message
    };
  }
};

// Fetch SMS delivery status
const getSMSDeliveryStatus = async (messageId) => {
  try {
    const username = process.env.AFRICASTALKING_USERNAME;
    const apiKey = process.env.AFRICASTALKING_API_KEY;

    if (!username || !apiKey) {
      return {
        success: false,
        message: 'Africa\'s Talking credentials not configured'
      };
    }

    const response = await axios.get(`https://api.africastalking.com/version1/messaging`, {
      params: {
        username: username,
        messageId: messageId
      },
      headers: {
        'Accept': 'application/json',
        'apiKey': apiKey
      }
    });

    const data = response.data;
    
    if (data.SMSMessageData && data.SMSMessageData.Recipients) {
      const recipient = data.SMSMessageData.Recipients[0];
      
      return {
        success: true,
        messageId: recipient.messageId,
        status: recipient.status,
        deliveryTime: recipient.deliveryTime,
        cost: recipient.cost
      };
    } else {
      return {
        success: false,
        message: 'Message not found'
      };
    }

  } catch (error) {
    console.error('SMS delivery status error:', error);
    return {
      success: false,
      message: error.message || 'Failed to fetch delivery status'
    };
  }
};

// Send voucher via SMS with formatted message
const sendVoucherSMS = async ({ phoneNumber, voucherCode, packageType, expiryDate }) => {
  try {
    const packages = {
      '1hour': '1 Hour',
      '1day': '1 Day', 
      '1week': '1 Week',
      '1month': '1 Month'
    };

    const message = `🎉 WiFi Payment Successful!\n\n` +
                   `Your Voucher: ${voucherCode}\n` +
                   `Package: ${packages[packageType]}\n` +
                   `Expires: ${new Date(expiryDate).toLocaleDateString()}\n\n` +
                   `Connect to WiFiPay_Guest and enter your voucher code.\n\n` +
                   `Need help? Contact support at support@wifipay.com`;

    return await sendSMS({
      to: phoneNumber,
      message: message
    });

  } catch (error) {
    console.error('Voucher SMS error:', error);
    return {
      success: false,
      message: error.message || 'Failed to send voucher SMS'
    };
  }
};

// Send payment confirmation SMS
const sendPaymentConfirmationSMS = async ({ phoneNumber, amount, transactionId, status }) => {
  try {
    const message = status === 'successful' 
      ? `✅ Payment Confirmed! UGX ${amount.toLocaleString()} received for WiFi voucher. Transaction ID: ${transactionId}`
      : `❌ Payment Failed. Transaction ID: ${transactionId}. Please try again or contact support.`;

    return await sendSMS({
      to: phoneNumber,
      message: message
    });

  } catch (error) {
    console.error('Payment confirmation SMS error:', error);
    return {
      success: false,
      message: error.message || 'Failed to send payment confirmation SMS'
    };
  }
};

module.exports = {
  sendSMS,
  sendBulkSMS,
  getSMSDeliveryStatus,
  sendVoucherSMS,
  sendPaymentConfirmationSMS
};