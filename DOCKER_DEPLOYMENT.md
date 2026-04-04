# Docker Deployment Guide with Nginx

## 🚀 Quick Start

### Development Environment
```bash
# Start all services (Postgres, Redis, PgAdmin)
docker-compose up -d postgres redis pgadmin

# Run migrations
npm run prisma:migrate

# Start dev server
npm run dev
```

### Production Deployment

#### 1. Build and Run with Docker Compose
```bash
# Build and start all services including the app
docker-compose up -d --build

# Check logs
docker-compose logs -f app

# Check health
curl http://localhost/health
```

#### 2. Build Docker Image Only
```bash
# Build the image
docker build -t certiprep-app .

# Run the container
docker run -d \
  -p 80:80 \
  -e DATABASE_URL="your_database_url" \
  -e NEXTAUTH_SECRET="your_secret" \
  --name certiprep \
  certiprep-app
```

## 📋 What's Included

### Dockerfile Features
- ✅ Multi-stage build for optimized image size
- ✅ Next.js standalone output mode
- ✅ Nginx reverse proxy with caching
- ✅ Gzip compression enabled
- ✅ Rate limiting configured
- ✅ Security headers
- ✅ Health check endpoint at `/health`

### Nginx Configuration
- **Static files caching**: 1 year cache for `_next/static`
- **API rate limiting**: 10 requests/second with burst of 20
- **General rate limiting**: 30 requests/second with burst of 50
- **Gzip compression**: Enabled for text and JSON files
- **Security headers**: XSS protection, frame options, etc.

## 🔧 Configuration

### Environment Variables
Create a `.env` file with:
```env
DATABASE_URL="postgresql://user:password@host:5432/db"
NEXTAUTH_URL="http://localhost"
NEXTAUTH_SECRET="your-secret-key"
REDIS_URL="redis://localhost:6379"
```

### Nginx Customization
Edit `nginx.conf` to customize:
- Rate limits
- Cache durations
- Security headers
- Upstream configuration

## 📊 Monitoring

### Check Container Status
```bash
# View all containers
docker-compose ps

# Check app logs
docker-compose logs -f app

# Check nginx logs
docker exec certiprep_app tail -f /var/log/nginx/access.log
docker exec certiprep_app tail -f /var/log/nginx/error.log
```

### Health Checks
```bash
# App health
curl http://localhost/health

# Postgres health
docker-compose exec postgres pg_isready -U certadmin

# Redis health
docker-compose exec redis redis-cli ping
```

## 🛠️ Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs app

# Rebuild without cache
docker-compose build --no-cache app
docker-compose up -d app
```

### Database connection issues
```bash
# Verify database is running
docker-compose ps postgres

# Test connection
docker-compose exec postgres psql -U certadmin -d certification_db
```

### Nginx issues
```bash
# Test nginx config
docker exec certiprep_app nginx -t

# Reload nginx
docker exec certiprep_app nginx -s reload
```

## 🔄 Updates and Maintenance

### Update Application
```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose up -d --build app

# Run migrations if needed
docker-compose exec app npx prisma migrate deploy
```

### Backup Database
```bash
# Create backup
docker-compose exec postgres pg_dump -U certadmin certification_db > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U certadmin certification_db < backup.sql
```

## 🌐 Production Deployment

### With SSL (Recommended)
Use a reverse proxy like Traefik or add SSL to nginx:

```nginx
server {
    listen 443 ssl http2;
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    # ... rest of config
}
```

### Cloud Deployment
- **AWS**: Use ECS/Fargate with RDS and ElastiCache
- **GCP**: Use Cloud Run with Cloud SQL and Memorystore
- **Azure**: Use Container Instances with Azure Database
- **DigitalOcean**: Use App Platform or Droplets

## 📈 Performance Tips

1. **Enable CDN**: Use CloudFlare or AWS CloudFront
2. **Database pooling**: Configure Prisma connection pool
3. **Redis caching**: Implement session and data caching
4. **Image optimization**: Use Next.js Image component
5. **Monitor**: Use tools like Datadog, New Relic, or Prometheus

## 🔒 Security Checklist

- [ ] Change default passwords in docker-compose.yml
- [ ] Use secrets management (AWS Secrets Manager, etc.)
- [ ] Enable SSL/TLS
- [ ] Configure firewall rules
- [ ] Regular security updates
- [ ] Monitor logs for suspicious activity
- [ ] Implement backup strategy
- [ ] Use environment-specific configs

## 📞 Support

For issues or questions, check:
- Application logs: `docker-compose logs app`
- Nginx logs: `docker exec certiprep_app tail -f /var/log/nginx/error.log`
- Database logs: `docker-compose logs postgres`
