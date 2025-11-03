const QRCode = require('qrcode');

// Generate QR code for WiFi voucher
const generateQRCode = async (voucherCode, options = {}) => {
  try {
    const {
      width = 200,
      height = 200,
      format = 'png',
      errorCorrectionLevel = 'M'
    } = options;

    // Create WiFi QR code data
    // Format: WIFI:T:WPA;S:<SSID>;P:<PASSWORD>;;
    const wifiData = `WIFI:T:WPA;S:WiFiPay_Guest;P:${voucherCode};;`;

    const qrOptions = {
      width: width,
      height: height,
      errorCorrectionLevel: errorCorrectionLevel,
      type: format === 'svg' ? 'svg' : 'png',
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    };

    const qrCodeDataURL = await QRCode.toDataURL(wifiData, qrOptions);
    
    return {
      success: true,
      qrCode: qrCodeDataURL,
      format: format
    };

  } catch (error) {
    console.error('QR Code generation error:', error);
    return {
      success: false,
      message: error.message || 'QR Code generation failed'
    };
  }
};

// Generate QR code with custom design
const generateCustomQRCode = async (voucherCode, customOptions = {}) => {
  try {
    const {
      width = 200,
      height = 200,
      primaryColor = '#000000',
      backgroundColor = '#FFFFFF',
      logo = null,
      logoWidth = 40,
      logoHeight = 40
    } = customOptions;

    // Create WiFi QR code data
    const wifiData = `WIFI:T:WPA;S:WiFiPay_Guest;P:${voucherCode};;`;

    const qrOptions = {
      width: width,
      height: height,
      errorCorrectionLevel: 'H', // High error correction for logo
      type: 'png',
      color: {
        dark: primaryColor,
        light: backgroundColor
      }
    };

    let qrCodeBuffer = await QRCode.toBuffer(wifiData, qrOptions);

    // If logo is provided, embed it in the QR code
    if (logo) {
      const { createCanvas, loadImage } = require('canvas');
      
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');
      
      // Draw QR code
      const qrImage = await loadImage(qrCodeBuffer);
      ctx.drawImage(qrImage, 0, 0, width, height);
      
      // Draw logo in center
      const logoImage = await loadImage(logo);
      const logoX = (width - logoWidth) / 2;
      const logoY = (height - logoHeight) / 2;
      
      // Clear area for logo
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(logoX - 5, logoY - 5, logoWidth + 10, logoHeight + 10);
      
      // Draw logo
      ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
      
      qrCodeBuffer = canvas.toBuffer('image/png');
    }

    return {
      success: true,
      qrCode: `data:image/png;base64,${qrCodeBuffer.toString('base64')}`,
      buffer: qrCodeBuffer
    };

  } catch (error) {
    console.error('Custom QR Code generation error:', error);
    return {
      success: false,
      message: error.message || 'Custom QR Code generation failed'
    };
  }
};

// Generate QR code for display in frontend
const generateQRCodeForDisplay = async (voucherCode, options = {}) => {
  try {
    const result = await generateQRCode(voucherCode, options);
    
    if (result.success) {
      return {
        success: true,
        qrCode: result.qrCode,
        html: `<img src="${result.qrCode}" alt="WiFi QR Code" style="width: 200px; height: 200px;" />`
      };
    } else {
      return result;
    }

  } catch (error) {
    console.error('QR Code display generation error:', error);
    return {
      success: false,
      message: error.message || 'QR Code display generation failed'
    };
  }
};

// Download QR code as file
const downloadQRCode = async (voucherCode, filename = null, options = {}) => {
  try {
    const result = await generateQRCode(voucherCode, options);
    
    if (result.success) {
      const fs = require('fs').promises;
      const path = require('path');
      
      const fileName = filename || `wifi-qrcode-${voucherCode}.png`;
      const filePath = path.join(__dirname, '..', 'downloads', fileName);
      
      // Ensure downloads directory exists
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      
      // Extract base64 data and save as file
      const base64Data = result.qrCode.split(',')[1];
      await fs.writeFile(filePath, Buffer.from(base64Data, 'base64'));
      
      return {
        success: true,
        filePath: filePath,
        filename: fileName
      };
    } else {
      return result;
    }

  } catch (error) {
    console.error('QR Code download error:', error);
    return {
      success: false,
      message: error.message || 'QR Code download failed'
    };
  }
};

module.exports = {
  generateQRCode,
  generateCustomQRCode,
  generateQRCodeForDisplay,
  downloadQRCode
};