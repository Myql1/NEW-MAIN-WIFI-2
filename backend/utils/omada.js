const axios = require('axios');

// TP-Link Omada Controller Integration
class OmadaController {
  constructor() {
    this.baseUrl = process.env.OMADA_CONTROLLER_URL;
    this.username = process.env.OMADA_USERNAME;
    this.password = process.env.OMADA_PASSWORD;
    this.site = process.env.OMADA_SITE || 'Default';
    this.token = null;
    this.tokenExpiry = null;
  }

  // Authenticate with Omada Controller
  async authenticate() {
    try {
      if (this.token && this.tokenExpiry && new Date() < this.tokenExpiry) {
        return { success: true, token: this.token };
      }

      const response = await axios.post(`${this.baseUrl}/api/v2/login`, {
        username: this.username,
        password: this.password
      });

      if (response.data.errorCode === 0) {
        this.token = response.data.result.token;
        // Token expires in 2 hours
        this.tokenExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000);
        
        return {
          success: true,
          token: this.token
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Authentication failed'
        };
      }

    } catch (error) {
      console.error('Omada authentication error:', error);
      return {
        success: false,
        message: error.message || 'Authentication failed'
      };
    }
  }

  // Get site information
  async getSiteInfo() {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.get(`${this.baseUrl}/api/v2/sites`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          sites: response.data.result.data
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to get site info'
        };
      }

    } catch (error) {
      console.error('Omada get site info error:', error);
      return {
        success: false,
        message: error.message || 'Failed to get site info'
      };
    }
  }

  // Create WiFi voucher
  async createVoucher({ duration, userCount = 1, usageQuota = 0, note = '' }) {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const voucherData = {
        duration: duration, // in minutes
        userCount: userCount,
        usageQuota: usageQuota, // 0 means unlimited
        note: note || 'WiFiPay Voucher'
      };

      const response = await axios.post(`${this.baseUrl}/api/v2/sites/${this.site}/hotspot/vouchers`, 
        voucherData, {
        headers: {
          'Authorization': `Bearer ${auth.token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          voucher: response.data.result
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to create voucher'
        };
      }

    } catch (error) {
      console.error('Omada create voucher error:', error);
      return {
        success: false,
        message: error.message || 'Failed to create voucher'
      };
    }
  }

  // Get voucher information
  async getVoucher(voucherId) {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.get(`${this.baseUrl}/api/v2/sites/${this.site}/hotspot/vouchers/${voucherId}`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          voucher: response.data.result
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to get voucher'
        };
      }

    } catch (error) {
      console.error('Omada get voucher error:', error);
      return {
        success: false,
        message: error.message || 'Failed to get voucher'
      };
    }
  }

  // Get all vouchers
  async getVouchers({ page = 1, pageSize = 20 } = {}) {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.get(`${this.baseUrl}/api/v2/sites/${this.site}/hotspot/vouchers`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        },
        params: {
          currentPage: page,
          currentPageSize: pageSize
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          vouchers: response.data.result.data,
          total: response.data.result.totalRows
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to get vouchers'
        };
      }

    } catch (error) {
      console.error('Omada get vouchers error:', error);
      return {
        success: false,
        message: error.message || 'Failed to get vouchers'
      };
    }
  }

  // Delete voucher
  async deleteVoucher(voucherId) {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.delete(`${this.baseUrl}/api/v2/sites/${this.site}/hotspot/vouchers/${voucherId}`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          message: 'Voucher deleted successfully'
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to delete voucher'
        };
      }

    } catch (error) {
      console.error('Omada delete voucher error:', error);
      return {
        success: false,
        message: error.message || 'Failed to delete voucher'
      };
    }
  }

  // Get hotspot clients
  async getHotspotClients() {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.get(`${this.baseUrl}/api/v2/sites/${this.site}/hotspot/clients`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          clients: response.data.result
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to get hotspot clients'
        };
      }

    } catch (error) {
      console.error('Omada get hotspot clients error:', error);
      return {
        success: false,
        message: error.message || 'Failed to get hotspot clients'
      };
    }
  }

  // Get network devices (APs, switches, etc.)
  async getNetworkDevices() {
    try {
      const auth = await this.authenticate();
      if (!auth.success) {
        return auth;
      }

      const response = await axios.get(`${this.baseUrl}/api/v2/sites/${this.site}/devices`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`
        }
      });

      if (response.data.errorCode === 0) {
        return {
          success: true,
          devices: response.data.result
        };
      } else {
        return {
          success: false,
          message: response.data.msg || 'Failed to get network devices'
        };
      }

    } catch (error) {
      console.error('Omada get network devices error:', error);
      return {
        success: false,
        message: error.message || 'Failed to get network devices'
      };
    }
  }
}

// Create and export singleton instance
const omadaController = new OmadaController();

// Wrapper functions for easier usage
const createVoucher = async (duration, userCount = 1, usageQuota = 0, note = '') => {
  return await omadaController.createVoucher({
    duration,
    userCount,
    usageQuota,
    note
  });
};

const getVoucher = async (voucherId) => {
  return await omadaController.getVoucher(voucherId);
};

const getVouchers = async (page = 1, pageSize = 20) => {
  return await omadaController.getVouchers({ page, pageSize });
};

const deleteVoucher = async (voucherId) => {
  return await omadaController.deleteVoucher(voucherId);
};

const getHotspotClients = async () => {
  return await omadaController.getHotspotClients();
};

const getNetworkDevices = async () => {
  return await omadaController.getNetworkDevices();
};

module.exports = {
  OmadaController,
  createVoucher,
  getVoucher,
  getVouchers,
  deleteVoucher,
  getHotspotClients,
  getNetworkDevices,
  omadaController
};