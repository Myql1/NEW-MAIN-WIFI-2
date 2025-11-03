# WiFiPay Backend API

A comprehensive backend API for WiFi payment systems with mobile money integration, SMS delivery, and WiFi voucher management.

## Features

- **Mobile Money Integration**: Airtel Money & MTN Mobile Money support
- **SMS Notifications**: Africa's Talking API integration for instant SMS delivery
- **WiFi Voucher Management**: TP-Link Omada Controller integration
- **Real-time Analytics**: Payment tracking and business intelligence
- **Multi-Router Support**: Manage multiple WiFi access points
- **Secure Payments**: PCI-compliant payment processing
- **Webhook Support**: Real-time payment and SMS status updates

## Technology Stack

- **Runtime**: Node.js 16+
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT tokens
- **Security**: Helmet, CORS, Rate Limiting
- **SMS**: Africa's Talking API
- **Mobile Money**: Airtel Money & MTN Mobile Money APIs
- **WiFi Management**: TP-Link Omada Controller API

## Quick Start

### Prerequisites
- Node.js 16+
- MongoDB 4.4+
- Git

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd wifipay-backend

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env
# Edit .env with your API credentials

# Start development server
npm run dev
```

### Environment Variables

Configure the following in your `.env` file:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/wifipay

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# Africa's Talking SMS API
AFRICASTALKING_USERNAME=your-at-username
AFRICASTALKING_API_KEY=your-at-api-key
AFRICASTALKING_FROM=WiFiPay

# TP-Link Omada Controller
OMADA_CONTROLLER_URL=https://your-omada-controller.com:8043
OMADA_USERNAME=admin
OMADA_PASSWORD=your-omada-password
OMADA_SITE=Default

# Airtel Money API
AIRTEL_MONEY_CLIENT_ID=your-airtel-client-id
AIRTEL_MONEY_CLIENT_SECRET=your-airtel-client-secret
AIRTEL_MONEY_ENVIRONMENT=sandbox
AIRTEL_MONEY_CURRENCY=UGX

# MTN Mobile Money API
MTN_MONEY_SUBSCRIPTION_KEY=your-mtn-subscription-key
MTN_MONEY_USER_ID=your-mtn-user-id
MTN_MONEY_API_KEY=your-mtn-api-key
MTN_MONEY_ENVIRONMENT=sandbox
MTN_MONEY_CURRENCY=UGX
```

## API Endpoints

### Payment Endpoints
- `POST /api/payments/process` - Process mobile money payment
- `GET /api/payments/verify/:transactionId` - Verify payment status
- `GET /api/payments/:transactionId` - Get payment details
- `GET /api/payments` - Get all payments (with pagination)
- `GET /api/payments/stats/analytics` - Get payment statistics
- `POST /api/payments/webhook` - Payment webhook endpoint

### Voucher Endpoints
- `POST /api/vouchers/generate` - Generate new WiFi voucher
- `GET /api/vouchers/:code` - Get voucher by code
- `GET /api/vouchers` - Get all vouchers (with pagination)
- `PUT /api/vouchers/:code/use` - Mark voucher as used
- `DELETE /api/vouchers/:code` - Delete voucher
- `GET /api/vouchers/stats/overview` - Get voucher statistics

### Router Management
- `GET /api/routers` - Get all routers
- `GET /api/routers/:id` - Get specific router
- `POST /api/routers` - Create new router
- `PUT /api/routers/:id` - Update router
- `DELETE /api/routers/:id` - Delete router
- `POST /api/routers/sync` - Sync with Omada Controller
- `GET /api/routers/stats/overview` - Get router statistics

### Analytics
- `GET /api/analytics/revenue` - Get revenue analytics
- `GET /api/analytics/packages` - Get package popularity
- `GET /api/analytics/payment-methods` - Get payment method stats
- `GET /api/analytics/activity-heatmap` - Get user activity heatmap
- `GET /api/analytics/dashboard-summary` - Get dashboard summary
- `GET /api/analytics/realtime` - Get real-time statistics

### SMS Management
- `POST /api/sms/send` - Send single SMS
- `POST /api/sms/send-bulk` - Send bulk SMS
- `GET /api/sms/delivery-status/:messageId` - Get SMS delivery status
- `POST /api/sms/send-voucher` - Send voucher SMS
- `POST /api/sms/send-payment-confirmation` - Send payment confirmation
- `POST /api/sms/resend` - Resend failed SMS

### Omada Controller
- `GET /api/omada/status` - Get Omada controller status
- `GET /api/omada/site-info` - Get site information
- `POST /api/omada/vouchers` - Create hotspot voucher
- `GET /api/omada/vouchers` - Get all vouchers
- `GET /api/omada/vouchers/:id` - Get specific voucher
- `DELETE /api/omada/vouchers/:id` - Delete voucher
- `GET /api/omada/hotspot-clients` - Get hotspot clients
- `GET /api/omada/network-devices` - Get network devices

## Payment Flow

1. **Initiate Payment**
   - Customer selects package and payment method
   - System initiates mobile money payment
   - Returns transaction ID for tracking

2. **Payment Verification**
   - Customer completes payment on mobile device
   - System verifies payment status via API
   - Webhook confirms successful payment

3. **Voucher Generation**
   - System generates WiFi voucher code
   - Creates voucher in Omada Controller
   - Associates voucher with payment

4. **SMS Delivery**
   - Sends voucher code via SMS
   - Includes connection instructions
   - Provides QR code for easy access

## Database Schema

### Payment Model
```javascript
{
  transactionId: String, // Unique transaction ID
  phoneNumber: String,   // Customer phone number
  packageType: String,   // 1hour, 1day, 1week, 1month
  amount: Number,        // Payment amount
  paymentMethod: String, // airtel, mtn
  status: String,        // pending, completed, failed
  voucherCode: String,   // Generated voucher code
  expiresAt: Date        // Voucher expiry date
}
```

### Voucher Model
```javascript
{
  code: String,          // Voucher code (WFP-XXXX-XXXX)
  packageType: String,   // Package type
  status: String,        // active, used, expired
  payment: ObjectId,     // Associated payment
  router: String,        // Router location
  expiresAt: Date,       // Expiry date
  usedAt: Date           // Usage timestamp
}
```

### Router Model
```javascript
{
  name: String,          // Router name
  location: String,      // Physical location
  ipAddress: String,     // IP address
  model: String,         // Device model
  status: String,        // online, offline, maintenance
  statistics: Object     // Usage statistics
}
```

## Security Features

- **HTTPS Only**: All communications encrypted
- **Rate Limiting**: Prevents abuse and DDoS
- **Input Validation**: Sanitizes all user inputs
- **JWT Authentication**: Secure API access
- **CORS Protection**: Cross-origin request control
- **Helmet Security**: HTTP security headers
- **Environment Variables**: Sensitive data protection

## Error Handling

The API uses consistent error responses:

```json
{
  "success": false,
  "error": "Error description",
  "message": "Detailed error message",
  "details": {} // Additional error details
}
```

## Testing

### Unit Tests
```bash
npm test
```

### API Testing
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Test payment processing
curl -X POST http://localhost:5000/api/payments/process \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"256770123456","packageType":"1day","paymentMethod":"airtel"}'
```

## Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### PM2 Process Manager
```bash
npm install -g pm2
pm2 start server.js --name wifipay-backend
pm2 startup
pm2 save
```

### Docker
```bash
docker build -t wifipay-backend .
docker run -d -p 5000:5000 --env-file .env wifipay-backend
```

## Monitoring

### Health Check
```bash
curl http://localhost:5000/api/health
```

### PM2 Monitoring
```bash
pm2 monit
```

### Log Management
```bash
pm2 logs wifipay-backend
pm2 install pm2-logrotate
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check MongoDB service status
   - Verify connection string
   - Check firewall settings

2. **API Authentication Failed**
   - Verify API credentials
   - Check environment variables
   - Review API provider status

3. **SMS Not Sending**
   - Check Africa's Talking credits
   - Verify sender ID approval
   - Review phone number format

4. **Payment Verification Failed**
   - Check webhook URLs
   - Verify API credentials
   - Review network connectivity

### Debug Mode
```bash
DEBUG=* npm start
```

## Performance Optimization

- **Database Indexing**: Optimized queries
- **Connection Pooling**: Efficient database connections
- **Caching**: Redis integration ready
- **Compression**: Gzip compression enabled
- **CDN Ready**: Static asset optimization

## Scaling

### Horizontal Scaling
- Load balancer ready
- Stateless architecture
- Database clustering support

### Vertical Scaling
- Process manager integration
- Memory optimization
- CPU utilization monitoring

## API Provider Documentation

- [Africa's Talking SMS API](https://developers.africastalking.com/)
- [Airtel Money API](https://developers.airtel.africa/)
- [MTN Mobile Money API](https://momodeveloper.mtn.com/)
- [TP-Link Omada API](https://www.tp-link.com/)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For technical support:
- Check the troubleshooting section
- Review API provider documentation
- Create an issue in the repository
- Contact the development team

## Changelog

### v1.0.0
- Initial release
- Mobile money integration
- SMS delivery system
- WiFi voucher management
- Admin dashboard API
- Real-time analytics
- Multi-router support