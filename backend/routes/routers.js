const express = require('express');
const router = express.Router();
const Router = require('../models/Router');
const { getNetworkDevices, getHotspotClients } = require('../utils/omada');

// Get all routers
router.get('/', async (req, res) => {
  try {
    const { status, isActive = true } = req.query;

    const query = { isActive: isActive === 'true' };
    if (status) query.status = status;

    const routers = await Router.find(query)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      routers
    });

  } catch (error) {
    console.error('Get routers error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get router by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const router = await Router.findById(id);
    if (!router) {
      return res.status(404).json({ error: 'Router not found' });
    }

    res.status(200).json({
      success: true,
      router
    });

  } catch (error) {
    console.error('Get router error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Create new router
router.post('/', async (req, res) => {
  try {
    const { name, location, ipAddress, model, settings } = req.body;

    if (!name || !location || !ipAddress || !model) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, location, ipAddress, model' 
      });
    }

    // Check if router with same IP already exists
    const existingRouter = await Router.findOne({ ipAddress });
    if (existingRouter) {
      return res.status(400).json({ 
        error: 'Router with this IP address already exists' 
      });
    }

    const router = new Router({
      name,
      location,
      ipAddress,
      model,
      settings: settings || {}
    });

    await router.save();

    res.status(201).json({
      success: true,
      message: 'Router created successfully',
      router
    });

  } catch (error) {
    console.error('Create router error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Update router
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, model, settings, status, isActive } = req.body;

    const router = await Router.findById(id);
    if (!router) {
      return res.status(404).json({ error: 'Router not found' });
    }

    // Update fields
    if (name) router.name = name;
    if (location) router.location = location;
    if (model) router.model = model;
    if (settings) router.settings = { ...router.settings, ...settings };
    if (status) router.status = status;
    if (typeof isActive === 'boolean') router.isActive = isActive;

    await router.save();

    res.status(200).json({
      success: true,
      message: 'Router updated successfully',
      router
    });

  } catch (error) {
    console.error('Update router error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Delete router
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const router = await Router.findById(id);
    if (!router) {
      return res.status(404).json({ error: 'Router not found' });
    }

    await Router.deleteOne({ _id: id });

    res.status(200).json({
      success: true,
      message: 'Router deleted successfully'
    });

  } catch (error) {
    console.error('Delete router error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Sync router data from Omada Controller
router.post('/sync', async (req, res) => {
  try {
    // Get network devices from Omada
    const devicesResult = await getNetworkDevices();
    
    if (!devicesResult.success) {
      return res.status(400).json({
        error: 'Failed to sync from Omada Controller',
        message: devicesResult.message
      });
    }

    const devices = devicesResult.devices;
    const syncResults = [];

    for (const device of devices) {
      if (device.type === 'ap' || device.type === 'switch') {
        // Update or create router record
        const routerData = {
          name: device.name || device.mac,
          location: device.location || 'Unknown Location',
          ipAddress: device.ip || device.mac,
          model: 'tplink-omada', // Default model
          status: device.status === 1 ? 'online' : 'offline',
          statistics: {
            totalClients: device.clientNum || 0,
            activeClients: device.clientNum || 0,
            lastUpdated: new Date()
          }
        };

        const existingRouter = await Router.findOne({ 
          $or: [
            { ipAddress: device.ip },
            { name: device.name }
          ]
        });

        if (existingRouter) {
          // Update existing router
          Object.assign(existingRouter, routerData);
          await existingRouter.save();
          syncResults.push({
            action: 'updated',
            router: existingRouter
          });
        } else {
          // Create new router
          const newRouter = new Router(routerData);
          await newRouter.save();
          syncResults.push({
            action: 'created',
            router: newRouter
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      message: 'Router sync completed',
      results: syncResults
    });

  } catch (error) {
    console.error('Router sync error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get router statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const [
      totalRouters,
      onlineRouters,
      offlineRouters,
      maintenanceRouters,
      modelStats
    ] = await Promise.all([
      Router.countDocuments({ isActive: true }),
      Router.countDocuments({ isActive: true, status: 'online' }),
      Router.countDocuments({ isActive: true, status: 'offline' }),
      Router.countDocuments({ isActive: true, status: 'maintenance' }),
      Router.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$model', count: { $sum: 1 } } }
      ])
    ]);

    // Calculate total active clients
    const totalActiveClients = await Router.aggregate([
      { $match: { isActive: true, status: 'online' } },
      { $group: { _id: null, total: { $sum: '$statistics.activeClients' } } }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total: totalRouters,
        online: onlineRouters,
        offline: offlineRouters,
        maintenance: maintenanceRouters,
        totalActiveClients: totalActiveClients[0]?.total || 0,
        modelStats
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

module.exports = router;