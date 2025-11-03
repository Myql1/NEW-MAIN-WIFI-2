const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Voucher = require('../models/Voucher');
const Router = require('../models/Router');

// Get revenue analytics
router.get('/revenue', async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '1d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '7d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '30d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '90d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
          }
        };
        break;
    }

    // Get daily revenue
    const dailyRevenue = await Payment.aggregate([
      {
        $match: {
          ...dateFilter,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 }
        }
      },
      {
        $sort: { '_id': 1 }
      }
    ]);

    // Format the data
    const formattedData = dailyRevenue.map(item => ({
      date: new Date(item._id.year, item._id.month - 1, item._id.day),
      revenue: item.revenue,
      transactions: item.transactions
    }));

    res.status(200).json({
      success: true,
      data: formattedData
    });

  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get package popularity analytics
router.get('/packages', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '30d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '90d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
          }
        };
        break;
    }

    const packageStats = await Payment.aggregate([
      {
        $match: {
          ...dateFilter,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$packageType',
          count: { $sum: 1 },
          revenue: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Format package names
    const packageNames = {
      '1hour': '1 Hour',
      '1day': '1 Day',
      '1week': '1 Week',
      '1month': '1 Month'
    };

    const formattedStats = packageStats.map(stat => ({
      package: packageNames[stat._id] || stat._id,
      packageType: stat._id,
      count: stat.count,
      revenue: stat.revenue,
      avgAmount: stat.avgAmount
    }));

    res.status(200).json({
      success: true,
      data: formattedStats
    });

  } catch (error) {
    console.error('Package analytics error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get payment method analytics
router.get('/payment-methods', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '30d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '90d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
          }
        };
        break;
    }

    const methodStats = await Payment.aggregate([
      {
        $match: {
          ...dateFilter,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          revenue: { $sum: '$amount' },
          percentage: { $sum: 1 }
        }
      }
    ]);

    // Calculate percentages
    const totalCount = methodStats.reduce((sum, stat) => sum + stat.count, 0);
    const formattedStats = methodStats.map(stat => ({
      method: stat._id,
      methodName: stat._id === 'airtel' ? 'Airtel Money' : 'MTN Mobile Money',
      count: stat.count,
      revenue: stat.revenue,
      percentage: ((stat.count / totalCount) * 100).toFixed(2)
    }));

    res.status(200).json({
      success: true,
      data: formattedStats
    });

  } catch (error) {
    console.error('Payment method analytics error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get user activity heatmap
router.get('/activity-heatmap', async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '7d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        };
        break;
      case '30d':
        dateFilter = {
          createdAt: {
            $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          }
        };
        break;
    }

    const activityData = await Payment.aggregate([
      {
        $match: {
          ...dateFilter,
          status: 'completed'
        }
      },
      {
        $project: {
          hour: { $hour: '$createdAt' },
          dayOfWeek: { $dayOfWeek: '$createdAt' },
          amount: 1
        }
      },
      {
        $group: {
          _id: {
            hour: '$hour',
            day: '$dayOfWeek'
          },
          count: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      },
      {
        $sort: { '_id.day': 1, '_id.hour': 1 }
      }
    ]);

    // Format data for heatmap
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    const heatmapData = days.map((day, dayIndex) => {
      const dayData = activityData.filter(item => item._id.day === dayIndex + 1);
      return {
        day,
        hours: hours.map(hour => {
          const hourData = dayData.find(item => item._id.hour === hour);
          return {
            hour,
            count: hourData ? hourData.count : 0,
            revenue: hourData ? hourData.revenue : 0
          };
        })
      };
    });

    res.status(200).json({
      success: true,
      data: heatmapData
    });

  } catch (error) {
    console.error('Activity heatmap error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get dashboard summary
router.get('/dashboard-summary', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      todayRevenue,
      todayTransactions,
      monthRevenue,
      monthTransactions,
      totalActiveVouchers,
      totalUsedVouchers,
      totalOnlineRouters,
      totalOfflineRouters
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { createdAt: { $gte: today }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Payment.countDocuments({ createdAt: { $gte: today }, status: 'completed' }),
      Payment.aggregate([
        { $match: { createdAt: { $gte: thisMonth }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Payment.countDocuments({ createdAt: { $gte: thisMonth }, status: 'completed' }),
      Voucher.countDocuments({ status: 'active' }),
      Voucher.countDocuments({ status: 'used' }),
      Router.countDocuments({ status: 'online', isActive: true }),
      Router.countDocuments({ status: 'offline', isActive: true })
    ]);

    const summary = {
      today: {
        revenue: todayRevenue[0]?.total || 0,
        transactions: todayTransactions
      },
      month: {
        revenue: monthRevenue[0]?.total || 0,
        transactions: monthTransactions
      },
      vouchers: {
        active: totalActiveVouchers,
        used: totalUsedVouchers
      },
      routers: {
        online: totalOnlineRouters,
        offline: totalOfflineRouters
      }
    };

    res.status(200).json({
      success: true,
      summary
    });

  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get real-time statistics
router.get('/realtime', async (req, res) => {
  try {
    const last5Minutes = new Date(Date.now() - 5 * 60 * 1000);

    const [
      recentPayments,
      recentVouchers,
      activeRouters,
      totalActiveClients
    ] = await Promise.all([
      Payment.countDocuments({ 
        createdAt: { $gte: last5Minutes },
        status: 'completed'
      }),
      Voucher.countDocuments({ 
        createdAt: { $gte: last5Minutes }
      }),
      Router.countDocuments({ 
        status: 'online',
        isActive: true,
        'statistics.lastUpdated': { $gte: last5Minutes }
      }),
      Router.aggregate([
        { 
          $match: { 
            status: 'online',
            isActive: true,
            'statistics.lastUpdated': { $gte: last5Minutes }
          }
        },
        { $group: { _id: null, total: { $sum: '$statistics.activeClients' } } }
      ])
    ]);

    const realtimeStats = {
      recentPayments,
      recentVouchers,
      activeRouters,
      totalActiveClients: totalActiveClients[0]?.total || 0,
      timestamp: new Date().toISOString()
    };

    res.status(200).json({
      success: true,
      stats: realtimeStats
    });

  } catch (error) {
    console.error('Real-time stats error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

module.exports = router;