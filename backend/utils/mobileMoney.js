const axios = require('axios');
const crypto = require('crypto');

// Airtel Money Integration
const initiateAirtelPayment = async ({ phoneNumber, amount, transactionId }) => {
  try {
    const environment = process.env.AIRTEL_MONEY_ENVIRONMENT || 'sandbox';
    const baseUrl = environment === 'production' 
      ? 'https://openapi.airtel.africa'
      : 'https://openapiuat.airtel.africa';

    // Get access token
    const tokenResponse = await axios.post(`${baseUrl}/auth/oauth2/token`, {
      client_id: process.env.AIRTEL_MONEY_CLIENT_ID,
      client_secret: process.env.AIRTEL_MONEY_CLIENT_SECRET,
      grant_type: 'client_credentials'
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'UG',
        'X-Currency': process.env.AIRTEL_MONEY_CURRENCY || 'UGX'
      }
    });

    const accessToken = tokenResponse.data.access_token;

    // Initiate payment
    const paymentResponse = await axios.post(`${baseUrl}/merchant/v1/payments/`, {
      reference: transactionId,
      subscriber: {
        country: 'UG',
        currency: process.env.AIRTEL_MONEY_CURRENCY || 'UGX',
        msisdn: phoneNumber
      },
      transaction: {
        amount: amount,
        country: 'UG',
        currency: process.env.AIRTEL_MONEY_CURRENCY || 'UGX',
        id: transactionId
      }
    }, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Country': 'UG',
        'X-Currency': process.env.AIRTEL_MONEY_CURRENCY || 'UGX'
      }
    });

    if (paymentResponse.data.status && paymentResponse.data.status.success) {
      return {
        success: true,
        transactionId: paymentResponse.data.data.transaction.id,
        response: paymentResponse.data
      };
    } else {
      return {
        success: false,
        message: paymentResponse.data.status.message || 'Payment initiation failed',
        response: paymentResponse.data
      };
    }

  } catch (error) {
    console.error('Airtel Money initiation error:', error);
    return {
      success: false,
      message: error.message || 'Payment initiation failed',
      response: error.response?.data || error.message
    };
  }
};

// MTN Mobile Money Integration
const initiateMTNPayment = async ({ phoneNumber, amount, transactionId }) => {
  try {
    const environment = process.env.MTN_MONEY_ENVIRONMENT || 'sandbox';
    const baseUrl = environment === 'production'
      ? 'https://proxy.momoapi.mtn.com'
      : 'https://sandbox.momodeveloper.mtn.com';

    // Get access token
    const tokenResponse = await axios.post(`${baseUrl}/collection/token/`, {}, {
      headers: {
        'Ocp-Apim-Subscription-Key': process.env.MTN_MONEY_SUBSCRIPTION_KEY,
        'Authorization': `Basic ${Buffer.from(`${process.env.MTN_MONEY_USER_ID}:${process.env.MTN_MONEY_API_KEY}`).toString('base64')}`
      }
    });

    const accessToken = tokenResponse.data.access_token;

    // Generate request to pay
    const paymentResponse = await axios.post(`${baseUrl}/collection/v1_0/requesttopay`, {
      amount: amount.toString(),
      currency: process.env.MTN_MONEY_CURRENCY || 'UGX',
      externalId: transactionId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: phoneNumber
      },
      payerMessage: `WiFi Payment ${transactionId}`,
      payeeNote: 'WiFi Access Voucher'
    }, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Reference-Id': transactionId,
        'X-Target-Environment': environment,
        'Ocp-Apim-Subscription-Key': process.env.MTN_MONEY_SUBSCRIPTION_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (paymentResponse.status === 202) {
      return {
        success: true,
        transactionId: transactionId,
        response: paymentResponse.data
      };
    } else {
      return {
        success: false,
        message: 'Payment initiation failed',
        response: paymentResponse.data
      };
    }

  } catch (error) {
    console.error('MTN Money initiation error:', error);
    return {
      success: false,
      message: error.message || 'Payment initiation failed',
      response: error.response?.data || error.message
    };
  }
};

// Verify payment status
const verifyPayment = async ({ transactionId, paymentMethod }) => {
  try {
    if (paymentMethod === 'airtel') {
      return await verifyAirtelPayment(transactionId);
    } else if (paymentMethod === 'mtn') {
      return await verifyMTNPayment(transactionId);
    } else {
      return {
        success: false,
        message: 'Invalid payment method'
      };
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    return {
      success: false,
      message: error.message || 'Payment verification failed'
    };
  }
};

// Verify Airtel payment
const verifyAirtelPayment = async (transactionId) => {
  try {
    const environment = process.env.AIRTEL_MONEY_ENVIRONMENT || 'sandbox';
    const baseUrl = environment === 'production' 
      ? 'https://openapi.airtel.africa'
      : 'https://openapiuat.airtel.africa';

    // Get access token
    const tokenResponse = await axios.post(`${baseUrl}/auth/oauth2/token`, {
      client_id: process.env.AIRTEL_MONEY_CLIENT_ID,
      client_secret: process.env.AIRTEL_MONEY_CLIENT_SECRET,
      grant_type: 'client_credentials'
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'UG',
        'X-Currency': process.env.AIRTEL_MONEY_CURRENCY || 'UGX'
      }
    });

    const accessToken = tokenResponse.data.access_token;

    // Verify payment
    const verificationResponse = await axios.get(`${baseUrl}/standard/v1/payments/${transactionId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Country': 'UG',
        'X-Currency': process.env.AIRTEL_MONEY_CURRENCY || 'UGX'
      }
    });

    const data = verificationResponse.data;
    
    if (data.status && data.status.success) {
      return {
        success: true,
        status: data.data.transaction.status === 'TS' ? 'successful' : 'pending',
        message: data.status.message,
        data: data.data
      };
    } else {
      return {
        success: false,
        status: 'failed',
        message: data.status?.message || 'Payment verification failed'
      };
    }

  } catch (error) {
    console.error('Airtel payment verification error:', error);
    return {
      success: false,
      status: 'failed',
      message: error.message || 'Payment verification failed'
    };
  }
};

// Verify MTN payment
const verifyMTNPayment = async (transactionId) => {
  try {
    const environment = process.env.MTN_MONEY_ENVIRONMENT || 'sandbox';
    const baseUrl = environment === 'production'
      ? 'https://proxy.momoapi.mtn.com'
      : 'https://sandbox.momodeveloper.mtn.com';

    // Get access token
    const tokenResponse = await axios.post(`${baseUrl}/collection/token/`, {}, {
      headers: {
        'Ocp-Apim-Subscription-Key': process.env.MTN_MONEY_SUBSCRIPTION_KEY,
        'Authorization': `Basic ${Buffer.from(`${process.env.MTN_MONEY_USER_ID}:${process.env.MTN_MONEY_API_KEY}`).toString('base64')}`
      }
    });

    const accessToken = tokenResponse.data.access_token;

    // Verify payment
    const verificationResponse = await axios.get(`${baseUrl}/collection/v1_0/requesttopay/${transactionId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Target-Environment': environment,
        'Ocp-Apim-Subscription-Key': process.env.MTN_MONEY_SUBSCRIPTION_KEY
      }
    });

    const data = verificationResponse.data;
    
    return {
      success: true,
      status: data.status === 'SUCCESSFUL' ? 'successful' : 
              data.status === 'PENDING' ? 'pending' : 'failed',
      message: `Payment ${data.status.toLowerCase()}`,
      data: data
    };

  } catch (error) {
    console.error('MTN payment verification error:', error);
    return {
      success: false,
      status: 'failed',
      message: error.message || 'Payment verification failed'
    };
  }
};

module.exports = {
  initiateAirtelPayment,
  initiateMTNPayment,
  verifyPayment,
  verifyAirtelPayment,
  verifyMTNPayment
};