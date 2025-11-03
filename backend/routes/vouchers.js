const express = require('express');
const router = express.Router();
const Voucher = require('../models/Voucher');
const { createVoucher, getVoucher, getVouchers, deleteVoucher } = require('../utils/omada');

// Generate new voucher
router.post('/generate', async (req, res) => {
  try {
    const { packageType, paymentId, router, generatedBy = 'system' } = req.body;

    if (!packageType || !paymentId || !router) {
      return res.status(400).json({ 
        error: 'Missing required fields: packageType, paymentId, router' 
      });
    }

    // Calculate duration based on package type
    const durations = {
      '1hour': 60,
      '1day': 1440,
      '1week': 10080,
      '1month': 43200
    };

    const duration = durations[packageType];
    if (!duration) {
      return res.status(400).json({ error: 'Invalid package type' });
    }

    // Create voucher in Omada Controller
    const omadaResult = await createVoucher(duration, 1, 0, `WiFiPay ${packageType}`);
    
    if (!omadaResult.success) {
      return res.status(400).json({ 
        error: 'Failed to create Omada voucher',
        message: omadaResult.message 
      });
    }

    // Save voucher to database
    const voucherCode = Voucher.generateCode();
    const expiresAt = new Date(Date.now() + duration * 60 * 1000);

    const voucher = new Voucher({
      code: voucherCode,
      packageType,
      payment: paymentId,
      router,
      expiresAt,
      generatedBy
    });

    await voucher.save();

    res.status(201).json({
      success: true,
      voucher: {
        code: voucherCode,
        omadaId: omadaResult.voucher.id,
        packageType,
        expiresAt,
        status: 'active'
      }
    });

  } catch (error) {
    console.error('Voucher generation error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get voucher by code
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const voucher = await Voucher.findOne({ code })
      .populate('payment', 'phoneNumber amount packageType')
      .populate('router', 'name location');

    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    res.status(200).json({
      success: true,
      voucher
    });

  } catch (error) {
    console.error('Get voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get all vouchers
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      packageType, 
      router 
    } = req.query;

    const query = {};
    
    if (status) query.status = status;
    if (packageType) query.packageType = packageType;
    if (router) query.router = router;

    const vouchers = await Voucher.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('payment', 'phoneNumber amount packageType')
      .populate('router', 'name location');

    const total = await Voucher.countDocuments(query);

    res.status(200).json({
      success: true,
      vouchers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    console.error('Get vouchers error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Mark voucher as used
router.put('/:code/use', async (req, res) => {
  try {
    const { code } = req.params;
    const { deviceId } = req.body;

    const voucher = await Voucher.findOne({ code });
    
    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    if (voucher.status !== 'active') {
      return res.status(400).json({ 
        error: 'Voucher is not active',
        status: voucher.status 
      });
    }

    if (voucher.isExpired()) {
      voucher.status = 'expired';
      await voucher.save();
      return res.status(400).json({ 
        error: 'Voucher has expired',
        status: 'expired' 
      });
    }

    // Mark as used
    await voucher.markAsUsed(deviceId);

    res.status(200).json({
      success: true,
      message: 'Voucher marked as used',
      voucher: {
        code: voucher.code,
        status: voucher.status,
        usedAt: voucher.usedAt,
        usedBy: voucher.usedBy
      }
    });

  } catch (error) {
    console.error('Use voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Delete voucher
router.delete('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const voucher = await Voucher.findOne({ code });
    
    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    // Delete from Omada Controller
    const omadaResult = await deleteVoucher(code);
    
    if (!omadaResult.success) {
      return res.status(400).json({ 
        error: 'Failed to delete Omada voucher',
        message: omadaResult.message 
      });
    }

    // Delete from database
    await Voucher.deleteOne({ code });

    res.status(200).json({
      success: true,
      message: 'Voucher deleted successfully'
    });

  } catch (error) {
    console.error('Delete voucher error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get voucher statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const { period = 'all' } = req.query;
    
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
      totalVouchers,
      activeVouchers,
      usedVouchers,
      expiredVouchers,
      packageStats
    ] = await Promise.all([
      Voucher.countDocuments(dateFilter),
      Voucher.countDocuments({ ...dateFilter, status: 'active' }),
      Voucher.countDocuments({ ...dateFilter, status: 'used' }),
      Voucher.countDocuments({ ...dateFilter, status: 'expired' }),
      Voucher.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$packageType', count: { $sum: 1 } } }
      ])
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total: totalVouchers,
        active: activeVouchers,
        used: usedVouchers,
        expired: expiredVouchers,
        packageStats
      }
    });

  } catch (error) {
    console.error('Voucher stats error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

module.exports = router;