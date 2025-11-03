const express = require('express');
const router = express.Router();
const { 
  omadaController,
  createVoucher,
  getVoucher,
  getVouchers,
  deleteVoucher,
  getHotspotClients,
  getNetworkDevices 
} = require('../utils/omada');

// Get Omada controller status
router.get('/status', async (req, res) => {
  try {
    const result = await omadaController.authenticate();

    if (result.success) {
      res.status(200).json({
        success: true,
        status: 'connected',
        message: 'Omada Controller is accessible'
      });
    } else {
      res.status(503).json({
        success: false,
        status: 'disconnected',
        error: result.message
      });
    }

  } catch (error) {
    console.error('Omada status error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get site information
router.get('/site-info', async (req, res) => {
  try {
    const result = await omadaController.getSiteInfo();

    if (result.success) {
      res.status(200).json({
        success: true,
        sites: result.sites
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Omada site info error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Create hotspot voucher
router.post('/vouchers', async (req, res) => {
  try {
    const { duration, userCount = 1, usageQuota = 0, note = '' } = req.body;

    if (!duration) {
      return res.status(400).json({ 
        error: 'Duration is required' 
      });
    }

    const result = await createVoucher(duration, userCount, usageQuota, note);

    if (result.success) {
      res.status(201).json({
        success: true,
        message: 'Voucher created successfully',
        voucher: result.voucher
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Create Omada voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get all vouchers
router.get('/vouchers', async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;

    const result = await getVouchers(parseInt(page), parseInt(pageSize));

    if (result.success) {
      res.status(200).json({
        success: true,
        vouchers: result.vouchers,
        total: result.total
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Get Omada vouchers error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get specific voucher
router.get('/vouchers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await getVoucher(id);

    if (result.success) {
      res.status(200).json({
        success: true,
        voucher: result.voucher
      });
    } else {
      res.status(404).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Get Omada voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Delete voucher
router.delete('/vouchers/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await deleteVoucher(id);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.message
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Delete Omada voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get hotspot clients
router.get('/hotspot-clients', async (req, res) => {
  try {
    const result = await getHotspotClients();

    if (result.success) {
      res.status(200).json({
        success: true,
        clients: result.clients
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Get hotspot clients error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get network devices
router.get('/network-devices', async (req, res) => {
  try {
    const result = await getNetworkDevices();

    if (result.success) {
      res.status(200).json({
        success: true,
        devices: result.devices
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }

  } catch (error) {
    console.error('Get network devices error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get router statistics
router.get('/router-stats', async (req, res) => {
  try {
    const devicesResult = await getNetworkDevices();
    const clientsResult = await getHotspotClients();

    if (!devicesResult.success || !clientsResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Failed to fetch router statistics'
      });
    }

    const devices = devicesResult.devices;
    const clients = clientsResult.clients;

    // Calculate statistics
    const totalDevices = devices.length;
    const onlineDevices = devices.filter(d => d.status === 1).length;
    const totalClients = clients.length;

    // Group devices by type
    const devicesByType = devices.reduce((acc, device) => {
      const type = device.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    // Calculate data usage if available
    let totalDataUsage = 0;
    devices.forEach(device => {
      if (device.dataUsage) {
        totalDataUsage += device.dataUsage;
      }
    });

    res.status(200).json({
      success: true,
      stats: {
        totalDevices,
        onlineDevices,
        totalClients,
        devicesByType,
        totalDataUsage,
        lastUpdated: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Router stats error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Webhook for Omada events
router.post('/webhook', async (req, res) => {
  try {
    const { event, data } = req.body;

    console.log('Omada Webhook received:', {
      event,
      data,
      timestamp: new Date().toISOString()
    });

    // Handle different webhook events
    switch (event) {
      case 'device_online':
        // Handle device coming online
        console.log('Device online:', data);
        break;
      case 'device_offline':
        // Handle device going offline
        console.log('Device offline:', data);
        break;
      case 'client_connected':
        // Handle client connection
        console.log('Client connected:', data);
        break;
      case 'client_disconnected':
        // Handle client disconnection
        console.log('Client disconnected:', data);
        break;
      case 'voucher_used':
        // Handle voucher usage
        console.log('Voucher used:', data);
        break;
      default:
        console.log('Unknown event:', event);
    }

    res.status(200).json({ 
      success: true,
      message: 'Webhook processed successfully' 
    });

  } catch (error) {
    console.error('Omada webhook error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

module.exports = router;