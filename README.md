# Distributed Cloud File Storage System - Microservices Architecture

A scalable, distributed cloud-based file storage solution split into independent microservices with dedicated databases, JWT authentication, and advanced access control.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      Client Applications                         │
└────────────────┬────────────────────────────────┬────────────────┘
                 │                                 │
      ┌──────────▼────────────┐      ┌────────────▼──────────────┐
      │   User-Service        │      │   File-Service            │
      │   (Port 5500)         │      │   (Port 5501)             │
      │                       │      │                           │
      │  ├─ /api/auth/*       │      │  ├─ /api/file/*           │
      │  ├─ /api/user/*       │      │  ├─ /api/share/*          │
      │  └─ /api/health       │      │  ├─ /api/access-logs/*    │
      │                       │      │  └─ /api/health           │
      └──────────┬────────────┘      └────────────┬──────────────┘
                 │                                 │
      ┌──────────▼────────────┐      ┌────────────▼──────────────┐
      │  User-Service DB      │      │  File-Service DB          │
      │  (RS0 Replica Set)    │      │  (RS1 Replica Set)        │
      │  Port 27017           │      │  Port 27018               │
      │  Database:            │      │  Database:                │
      │  - users              │      │  - files (TTL: 48h)       │
      │  - (isolated)         │      │  - accessLogs (TTL: 90d)  │
      └───────────────────────┘      └───────────────────────────┘
```

## Services

### User-Service
**Responsibilities:**
- User registration with password hashing (bcrypt)
- User authentication with JWT token generation
- Token verification for inter-service communication
- User profile management
- Role-based access control (Admin/User)
- User account status management

**Endpoints:**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login, returns JWT
- `POST /api/auth/verify` - Verify JWT token
- `GET /api/auth/validate/:uid` - Validate user exists (inter-service)
- `GET /api/user/:uid` - Get user profile
- `PUT /api/user/:uid` - Update user profile
- `GET /api/health` - Service health check

**Database:** `cloud-storage-user`
- Collection: `users` (uid, username, password-hashed, role, account_status)

---

### File-Service
**Responsibilities:**
- File metadata management
- File sharing with public share URLs
- 48-hour TTL (Time-To-Live) automatic deletion
- Access logging and audit trails
- Public file access without authentication
- Download count tracking

**Endpoints:**
- `POST /api/file` - Upload file metadata (authenticated)
- `GET /api/file/:file_id` - Get file metadata
- `DELETE /api/file/:file_id` - Delete file (owner only)
- `GET /api/file/user/files` - List user's files
- `POST /api/share/:file_id` - Generate share URL (owner only)
- `DELETE /api/share/:file_id` - Disable sharing (owner only)
- `GET /api/share/:share_url` - Access shared file publicly
- `GET /api/access-logs` - Get access logs (admin only)
- `GET /api/access-logs/stats` - Access statistics (admin only)
- `GET /api/health` - Service health check

**Database:** `cloud-storage-file`
- Collection: `files` (file_id, uploader_uid, share_url, TTL: 48 hours)
- Collection: `accessLogs` (file_id, accessed_by_uid, ip_address, TTL: 90 days)

---

## Technology Stack

- **Runtime:** Node.js (ESM modules)
- **Framework:** Express.js
- **Database:** MongoDB with Replica Sets
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcrypt
- **Container:** Docker & Docker Compose
- **Inter-service:** HTTP REST API with circuit breaker pattern

---

## Prerequisites

- Node.js v18+
- npm v9+
- Docker & Docker Compose
- MongoDB 7+
- curl or Postman (for API testing)

---

## Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd Distributed-Cloud-File-Storage-System
```

### 2. Install Dependencies
```bash
# User-Service
cd user-service
npm install
cd ..

# File-Service
cd file-service
npm install
cd ..
```

### 3. Setup Environment Files
```bash
# User-Service environment already exists
cp user-service/.env.development.local user-service/.env.development.local

# File-Service environment already exists
cp file-service/.env.development.local file-service/.env.development.local

# Edit .env files with your configuration
# Change JWT_SECRET to a strong random string
```

---

## Running the Services

### Option 1: Using Docker Compose (Recommended)
```bash
# Start all services (both services + both databases)
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f user-service
docker-compose logs -f file-service

# Stop all services
docker-compose down
```

### Option 2: Local Development
```bash
# Terminal 1: Start User-Service
cd user-service
npm run dev

# Terminal 2: Start File-Service
cd file-service
npm run dev

# Requires local MongoDB instances running on ports 27017 & 27018
```

### Option 3: Production Deployment
```bash
# Build Docker images
docker build -t user-service:1.0.0 ./user-service
docker build -t file-service:1.0.0 ./file-service

# Use docker-compose.prod.yml for production
docker-compose -f docker-compose.prod.yml up -d
```

---

## API Usage Examples

### 1. User Registration
```bash
curl -X POST http://localhost:5500/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "password": "securePassword123"
  }'

# Response:
{
  "success": true,
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "uid": "550e8400-e29b-41d4-a716-446655440000",
    "username": "john_doe",
    "role": "User"
  }
}
```

### 2. User Login
```bash
curl -X POST http://localhost:5500/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "password": "securePassword123"
  }'
```

### 3. Upload File Metadata
```bash
JWT_TOKEN="<token-from-login>"

curl -X POST http://localhost:5501/api/file \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "document.pdf",
    "file_hash": "abc123def456ghi789",
    "size": 2048576,
    "region": "us-east-1",
    "storage_path": "/cloud-storage/files/document.pdf"
  }'

# Response includes file_id with 48-hour expiration
```

### 4. Generate Share URL
```bash
FILE_ID="<file-id-from-upload>"

curl -X POST http://localhost:5501/api/share/$FILE_ID \
  -H "Authorization: Bearer $JWT_TOKEN"

# Response:
{
  "success": true,
  "share_url": "abc123def456ghi789jkl",
  "share_link": "/api/share/abc123def456ghi789jkl"
}
```

### 5. Access Shared File Publicly
```bash
SHARE_URL="abc123def456ghi789jkl"

curl http://localhost:5501/api/share/$SHARE_URL

# No authentication required - logs access with "Guest"
```

### 6. View Access Logs (Admin Only)
```bash
ADMIN_TOKEN="<admin-jwt-token>"

curl http://localhost:5501/api/access-logs \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json"

# Query parameters:
# ?file_id=<file-id>  - Filter by file
# ?days=7              - Last N days (default: 7)
# ?limit=100           - Max results (default: 100)
```

---

## Database Architecture

### User-Service Database Schema

**Collection: users**
```javascript
{
  _id: ObjectId,
  uid: String (UUID, unique),
  username: String (unique),
  password: String (bcrypt hashed),
  role: String (enum: ["Admin", "User"]),
  account_status: String (enum: ["active", "suspended"]),
  created_at: Date,
  updated_at: Date
}
```

**Indexes:**
- `uid` (unique, sparse)
- `username` (unique, sparse)

---

### File-Service Database Schema

**Collection: files**
```javascript
{
  _id: ObjectId,
  file_id: String (UUID, unique),
  uploader_uid: String (reference to users.uid),
  filename: String,
  file_hash: String (unique),
  size: Number,
  region: String,
  storage_path: String,
  share_url: String (unique, sparse),
  share_enabled: Boolean,
  max_download_count: Number,
  current_download_count: Number,
  created_date: Date,
  expiration_time: Date (TTL: auto-delete),
  status: String (enum: ["Available", "Marked for Deletion", "Expired"]),
  upload_timestamp: Date,
  updated_at: Date
}
```

**Indexes:**
- `file_id` (unique, sparse)
- `uploader_uid` (indexed)
- `file_hash` (unique, sparse)
- `share_url` (unique, sparse)
- `expiration_time` (TTL: 0 seconds - auto-deletes when expired)

**Collection: accessLogs**
```javascript
{
  _id: ObjectId,
  access_log_id: String (UUID, unique),
  file_id: String (reference to files.file_id),
  accessed_by_uid: String (or "Guest" for public access),
  ip_address: String,
  user_agent: String,
  access_type: String (enum: ["download", "preview", "share_generated"]),
  timestamp: Date (TTL: auto-delete after 90 days)
}
```

**Indexes:**
- `access_log_id` (unique, sparse)
- `file_id` (indexed)
- `accessed_by_uid` (indexed)
- `timestamp` (TTL: 7776000 seconds = 90 days)

---

## TTL (Time-To-Live) Configuration

### Files Expiration (48 hours)
Files automatically deleted 48 hours after upload:
```javascript
fileSchema.index({ expiration_time: 1 }, { expireAfterSeconds: 0 });
```

**Pre-save hook automatically sets:**
```javascript
expiration_time = Date.now() + 48 * 60 * 60 * 1000
```

### Access Logs Retention (90 days)
Access logs automatically deleted after 90 days:
```javascript
accessLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 });
```

---

## Replica Set Configuration

### Why Replica Sets?
- **Durability:** `w=majority` ensures writes replicated to majority
- **Fault Tolerance:** Automatic failover if primary goes down
- **Session Support:** Required for distributed transactions
- **High Availability:** Zero-downtime deployments

### Connection Strings
```
User-Service: mongodb://localhost:27017/cloud-storage-user?retryWrites=true&w=majority
File-Service: mongodb://localhost:27018/cloud-storage-file?retryWrites=true&w=majority
```

---

## Inter-Service Communication

### User-Service Client (File-Service)
File-Service calls User-Service to:
1. Verify JWT tokens for authenticated requests
2. Validate user exists before operations
3. Check user role (Admin permissions)

**Features:**
- 5-minute cache for verified users
- Graceful degradation if User-Service down
- Automatic retry with exponential backoff
- Circuit breaker pattern for reliability

**Public file access (via share_url) works even if User-Service is down**

---

## Error Handling

### Graceful Degradation
- **User-Service Down:** File-Service can still serve public files
- **Database Down:** Services return 503 Service Unavailable
- **TTL Index Missing:** Service throws error on startup (prevents data loss)

### HTTP Status Codes
- `200 OK` - Successful
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing/invalid token
- `403 Forbidden` - Access denied
- `404 Not Found` - Resource not found
- `409 Conflict` - Duplicate (username, file_hash)
- `410 Gone` - File expired
- `429 Too Many Requests` - Download limit exceeded
- `503 Service Unavailable` - Service/database down

---

## Health Checks

### User-Service
```bash
curl http://localhost:5500/api/health
```

Response:
```json
{
  "status": "UP",
  "service": "User-Service",
  "database": "connected",
  "timestamp": "2024-01-02T12:34:56.789Z",
  "uptime": "123s"
}
```

### File-Service
```bash
curl http://localhost:5501/api/health
```

Response:
```json
{
  "status": "UP",
  "service": "File-Service",
  "database": "connected",
  "ttlIndexes": "validated",
  "userService": "reachable",
  "timestamp": "2024-01-02T12:34:56.789Z",
  "uptime": "456s"
}
```

---

## Migration from Monolith

See [MIGRATION.md](./MIGRATION.md) for detailed step-by-step migration guide including:
- Data backup & verification
- Database migration
- Service deployment
- Integration testing
- Cutover procedure
- Rollback plan
- Troubleshooting guide

---

## Environment Variables

### User-Service (`.env.development.local`)
```env
USER_SERVICE_PORT=5500
USER_SERVICE_NODE_ENV=development
USER_SERVICE_DB_URI=mongodb://localhost:27017/cloud-storage-user?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRY=7d
BCRYPT_ROUNDS=10
```

### File-Service (`.env.development.local`)
```env
FILE_SERVICE_PORT=5501
FILE_SERVICE_NODE_ENV=development
FILE_SERVICE_DB_URI=mongodb://localhost:27018/cloud-storage-file?retryWrites=true&w=majority
USER_SERVICE_URL=http://localhost:5500
JWT_SECRET=your-super-secret-jwt-key
SHARE_TOKEN_LENGTH=32
FILE_EXPIRY_HOURS=48
USER_SERVICE_TIMEOUT=5000
USER_SERVICE_RETRY_ATTEMPTS=3
```

---

## Project Structure

```
Distributed-Cloud-File-Storage-System/
│
├── user-service/
│   ├── app.js
│   ├── package.json
│   ├── Dockerfile
│   ├── configs/env.config.js
│   ├── database/mongodb.database.js
│   ├── models/user.model.js
│   ├── routes/auth.route.js
│   ├── routes/user.route.js
│   ├── controllers/auth.controller.js
│   ├── controllers/user.controller.js
│   ├── middlewares/auth.middleware.js
│   ├── middlewares/error.middleware.js
│   └── utils/password.util.js, jwt.util.js
│
├── file-service/
│   ├── app.js
│   ├── package.json
│   ├── Dockerfile
│   ├── configs/env.config.js
│   ├── database/mongodb.database.js
│   ├── models/file.model.js
│   ├── models/accessLog.model.js
│   ├── routes/file.route.js
│   ├── routes/share.route.js
│   ├── routes/access.route.js
│   ├── controllers/file.controller.js
│   ├── controllers/share.controller.js
│   ├── controllers/access.controller.js
│   ├── middlewares/auth.middleware.js
│   ├── middlewares/serviceAuth.middleware.js
│   ├── middlewares/error.middleware.js
│   ├── utils/userService.util.js, share.util.js, ttl.util.js
│   └── services/userServiceClient.js
│
├── docker-compose.yml
├── docker-compose.prod.yml
├── init-user-rs.sh
├── init-file-rs.sh
├── UPDATE.md (Architecture & Implementation Plan)
├── MIGRATION.md (Migration Guide)
└── README.md (This file)
```

---

## Development Workflow

### Running Tests
```bash
# User-Service tests
cd user-service
npm test

# File-Service tests
cd file-service
npm test
```

### Linting
```bash
# ESLint check
npm run lint

# Fix lint errors
npm run lint:fix
```

### Development Mode (Hot Reload)
```bash
# User-Service
cd user-service
npm run dev

# File-Service (separate terminal)
cd file-service
npm run dev
```

---

## Performance Optimization

### Database Indexes
All critical queries are indexed:
- User lookups by uid and username
- File lookups by file_id and uploader_uid
- Access log queries by timestamp (for TTL cleanup)

### Caching Strategy
- User verification results cached for 5 minutes
- Reduces inter-service calls during traffic spikes
- Automatic cache invalidation

### Connection Pooling
- Mongoose manages MongoDB connection pools
- Default: 10 connections per service
- Configurable via `MONGO_POOL_SIZE`

---

## Security Considerations

### Authentication
- JWT tokens expire after 7 days
- Passwords hashed with bcrypt (10 rounds)
- Tokens verified on every protected endpoint

### Inter-Service Communication
- HTTP calls from File-Service to User-Service (no mTLS in current version)
- Cache fallback for graceful degradation
- Service-to-service headers in place for future OAuth

### File Access
- Share URLs are 32-character random tokens
- Public access doesn't require authentication
- All access logged with IP and user-agent

---

## Monitoring & Logging

### Centralized Logs
```bash
docker-compose logs -f                # All services
docker-compose logs -f user-service   # Specific service
```

### Metrics to Monitor
- Service uptime
- Database connection pool usage
- API response times
- Failed authentications
- TTL index cleanup rate

### Recommended Monitoring Stack
- Prometheus for metrics collection
- Grafana for visualization
- ELK Stack for centralized logging

---

## Troubleshooting

### TTL Index Not Working
```bash
# Verify index exists
mongosh "mongodb://localhost:27018/cloud-storage-file" <<EOF
db.files.getIndexes()
EOF

# Recreate if missing
mongosh "mongodb://localhost:27018/cloud-storage-file" <<EOF
db.files.dropIndex("expiration_time_1")
db.files.createIndex({ expiration_time: 1 }, { expireAfterSeconds: 0 })
EOF
```

### User-Service Connection Errors
```bash
# Check service logs
docker-compose logs user-service

# Check health endpoint
curl http://localhost:5500/api/health

# Restart service
docker-compose restart user-service
```

### Database Connection Issues
```bash
# Verify Replica Set status
docker exec user-db mongosh --eval "rs.status()"
docker exec file-db mongosh --eval "rs.status()"

# Check database logs
docker-compose logs user-db
docker-compose logs file-db
```

---

## Contributing

1. Create feature branch: `git checkout -b feature/new-feature`
2. Commit changes: `git commit -m "Add new feature"`
3. Push to branch: `git push origin feature/new-feature`
4. Open Pull Request

---

## License

MIT License - See LICENSE file for details

---

## Support

For issues, questions, or suggestions:
1. Check [MIGRATION.md](./MIGRATION.md) for migration help
2. Check [UPDATE.md](./UPDATE.md) for architecture details
3. Review logs: `docker-compose logs -f`
4. File GitHub issue with service name and error message

---

## Version History

- **v1.0.0** (January 2024) - Initial microservices release
  - Split monolith into User-Service and File-Service
  - JWT authentication
  - 48-hour file TTL
  - Access logging
  - Replica Set support
