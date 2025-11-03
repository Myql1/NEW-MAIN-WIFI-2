# WiFiPay Backend Deployment Guide

## Overview
This guide provides comprehensive instructions for deploying the WiFiPay backend system with full API integrations for mobile money payments, SMS delivery, and WiFi voucher management.

## Prerequisites
- Node.js 16+ and npm
- MongoDB 4.4+
- Git
- SSL Certificate (for production)
- Domain name (for production)

## Quick Start

### 1. Clone and Setup
```bash
git clone <repository-url>
cd wifipay-backend
npm install
```

### 2. Environment Configuration
```bash
cp .env.example .env
# Edit .env with your actual credentials
```

### 3. Start Development Server
```bash
npm run dev
```

## Detailed Setup Instructions

### Step 1: Environment Variables

Create `.env` file with the following configurations:

```env
# Server Configuration
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://your-frontend-domain.com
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

### Step 2: API Provider Setup

#### Africa's Talking SMS API
1. Sign up at [Africa's Talking](https://account.africastalking.com)
2. Create an app and get your API credentials
3. Purchase SMS credits
4. Set your sender ID (requires approval)

#### TP-Link Omada Controller
1. Ensure your Omada Controller is accessible via HTTPS
2. Create a dedicated API user with admin privileges
3. Configure firewall rules to allow API access
4. Test connectivity using the provided API endpoints

#### Airtel Money API
1. Register at [Airtel Developer Portal](https://developers.airtel.africa)
2. Complete KYC requirements
3. Get sandbox credentials for testing
4. Apply for production access
5. Configure webhook URLs for payment notifications

#### MTN Mobile Money API
1. Register at [MTN Developer Portal](https://momodeveloper.mtn.com)
2. Complete business verification
3. Get API credentials for sandbox
4. Apply for production access
5. Set up webhook endpoints for callbacks

### Step 3: Database Setup

#### MongoDB Installation (Ubuntu)
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

#### Database Configuration
```bash
# Create database and user
mongo
use wifipay
db.createUser({
  user: "wifipay_user",
  pwd: "your-secure-password",
  roles: [{ role: "readWrite", db: "wifipay" }]
})
```

### Step 4: SSL Certificate Setup

#### Using Let's Encrypt (Recommended)
```bash
sudo apt update
sudo apt install certbot nginx
sudo certbot certonly --standalone -d your-domain.com
```

#### Manual Certificate Installation
1. Place certificate files in `/etc/ssl/certs/`
2. Update your web server configuration
3. Configure automatic renewal

### Step 5: Production Deployment

#### Option 1: PM2 (Recommended)
```bash
npm install -g pm2
pm2 start server.js --name wifipay-backend
pm2 startup
pm2 save
```

#### Option 2: Systemd Service
Create `/etc/systemd/system/wifipay.service`:
```ini
[Unit]
Description=WiFiPay Backend Service
After=network.target

[Service]
Type=simple
User=nodeuser
WorkingDirectory=/path/to/wifipay-backend
ExecStart=/usr/bin/node server.js
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable wifipay
sudo systemctl start wifipay
```

#### Option 3: Docker Deployment
Create `Dockerfile`:
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

Build and run:
```bash
docker build -t wifipay-backend .
docker run -d -p 5000:5000 --env-file .env wifipay-backend
```

### Step 6: Reverse Proxy Setup (Nginx)

Create `/etc/nginx/sites-available/wifipay`:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/wifipay /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 7: Webhook Configuration

Configure webhooks in your API provider dashboards:

#### Africa's Talking Webhook
URL: `https://your-domain.com/api/sms/webhook`
Events: SMS delivery status

#### Airtel Money Webhook
URL: `https://your-domain.com/api/payments/webhook`
Events: Payment status updates

#### MTN Mobile Money Webhook
URL: `https://your-domain.com/api/payments/webhook`
Events: Payment completion

#### Omada Controller Webhook (Optional)
URL: `https://your-domain.com/api/omada/webhook`
Events: Device status, client connections

### Step 8: Monitoring and Logging

#### Setup PM2 Monitoring
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 10
pm2 set pm2-logrotate:compress true
```

#### Setup Health Checks
Create monitoring endpoint:
```bash
curl -f https://your-domain.com/api/health || echo "Service down"
```

#### Setup Log Monitoring
```bash
# Install log monitoring
crontab -e
# Add: */5 * * * * curl -f https://your-domain.com/api/health > /dev/null || systemctl restart wifipay
```

### Step 9: Security Hardening

#### Firewall Configuration (UFW)
```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

#### Rate Limiting
Configure rate limiting in your application and reverse proxy.

#### Database Security
- Use strong passwords
- Enable authentication
- Restrict network access
- Regular backups

### Step 10: Testing

#### Test API Endpoints
```bash
# Test health endpoint
curl https://your-domain.com/api/health

# Test payment processing
curl -X POST https://your-domain.com/api/payments/process \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"256770123456","packageType":"1day","paymentMethod":"airtel"}'

# Test SMS sending
curl -X POST https://your-domain.com/api/sms/send \
  -H "Content-Type: application/json" \
  -d '{"to":"256770123456","message":"Test SMS"}'
```

#### Load Testing
```bash
# Install artillery
npm install -g artillery

# Run load test
artillery run load-test.yml
```

### Step 11: Backup and Recovery

#### Database Backup
```bash
#!/bin/bash
# Add to crontab for daily backups
DATE=$(date +%Y%m%d)
mongodump --db wifipay --out /backup/wifipay-$DATE
tar -czf /backup/wifipay-$DATE.tar.gz /backup/wifipay-$DATE
rm -rf /backup/wifipay-$DATE
```

#### Application Backup
```bash
# Backup application files
tar -czf /backup/wifipay-app-$(date +%Y%m%d).tar.gz /path/to/wifipay-backend
```

## Troubleshooting

### Common Issues

1. **API Connection Failed**
   - Check network connectivity
   - Verify API credentials
   - Check firewall settings
   - Review SSL certificates

2. **SMS Not Sending**
   - Verify Africa's Talking credits
   - Check sender ID approval
   - Review phone number format
   - Check webhook configuration

3. **Payment Verification Failed**
   - Verify webhook URLs
   - Check API credentials
   - Review payment provider status
   - Check network connectivity

4. **Database Connection Failed**
   - Check MongoDB service status
   - Verify connection string
   - Check user permissions
   - Review firewall settings

### Debug Mode
Enable debug logging:
```bash
DEBUG=* npm start
```

### Log Analysis
```bash
# View application logs
pm2 logs wifipay-backend

# View system logs
sudo journalctl -u wifipay -f

# View nginx logs
sudo tail -f /var/log/nginx/error.log
```

## Performance Optimization

### Database Optimization
- Create appropriate indexes
- Use connection pooling
- Regular database maintenance
- Monitor query performance

### Application Optimization
- Enable gzip compression
- Use CDN for static assets
- Implement caching strategies
- Monitor memory usage

### Server Optimization
- Use process managers
- Configure load balancing
- Optimize server settings
- Monitor resource usage

## Monitoring and Alerting

### Setup Monitoring
- CPU and memory usage
- Database performance
- API response times
- Error rates
- Payment success rates

### Setup Alerts
- Service downtime
- High error rates
- Payment failures
- SMS delivery issues
- Database connection problems

## Scaling

### Horizontal Scaling
- Use load balancers
- Implement session management
- Use database clustering
- Configure auto-scaling

### Vertical Scaling
- Increase server resources
- Optimize application performance
- Use faster storage
- Upgrade network infrastructure

## Maintenance

### Regular Tasks
- Update dependencies
- Apply security patches
- Monitor logs
- Review performance metrics
- Backup data
- Test disaster recovery

### Security Updates
- Keep Node.js updated
- Update npm packages
- Review security advisories
- Update SSL certificates
- Review access logs

## Support

For technical support:
- Check application logs
- Review API provider documentation
- Contact your API providers
- Consult the troubleshooting section
- Review security best practices

## Next Steps

After successful deployment:
1. Monitor system performance
2. Set up alerts and monitoring
3. Train your team on the system
4. Create operational procedures
5. Plan for scaling and growth
6. Regular security reviews
7. Performance optimization
8. Feature enhancements