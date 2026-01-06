# Distributed Cloud File Storage System

A resilient, **distributed microservices** storage platform designed for fault tolerance and high availability.
It features **User-Service** (Auth) and **File-Service** (Storage) with **Dual-Write Consistency**, **Persistent Backup Queues**, and **Logical Database Sharding**.

## Key Features

- **Microservices Architecture:** Decoupled Auth and Storage services.
- **Distributed Data:** Primary and Backup databases for redundancy.
- **Fault Tolerance:** Persistent Job Queue ensures backups never fail, even across server restarts.
- **Smart Configuration:** Auto-detects and adapts to missing environment variables.
- **Dual Rights:** User data is simultaneously written to Primary and Backup storage paths.

## Services

### User-Service

- **Role:** Authentication & Profile Management.
- **Data:** Dedicated Primary and Backup MongoDB connections (`users` collection).
- **Features:**
  - Signup/login with bcrypt + JWT
  - Role-based access (Admin/User)
  - Token verification for File-Service
  - Health monitoring of distributed DBs

Endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify`
- `GET /api/user/:uid`
- `GET /api/health`

### File-Service

- **Role:** File Metadata & Storage Management.
- **Data:** Dedicated Primary and Backup MongoDB connections (`files` collection).
- **Storage:** Dual-write to Primary and Backup directories.
- **Features:**
  - **Reliable Uploads:** Persistent Queue ensures eventual consistency.
  - **Automatic Retries:** Exponential backoff for failed backups.
  - **TTL:** 48h file expiration, 90d log retention.
  - **Share:** Public share URLs.

Endpoints:

- `POST /api/file` (Async Backup)
- `GET /api/file/:file_id`
- `DELETE /api/file/:file_id`
- `GET /api/health`

---

## Distributed Architecture

### 1. Database Sharding (Logical)

To simulate a distributed system on limited hardware, we utilize **Logical Sharding**:

- **Primary Connection:** Handles real-time user requests.
- **Backup Connection:** Stores redundant copies of metadata.
- **Fault Isolation:** If the Primary DB fails, the system detects it (Health Check) but preserves Backup data.

### 2. Persistent Job Queue (Reliability)

We implemented a **MongoDB-backed Job Queue** (`backup_jobs` collection) to decouple uploads from backups.

- **Flow:** User Upload -> Save to Primary -> Enqueue Job -> Return Success.
- **Worker:** A background worker picks up "PENDING" jobs and copies data to Backup.
- **Crash Recovery:** If the server crashes, pending jobs remain in the DB and are processed immediately upon restart.
- **Retries:** Failed backups are retried with exponential backoff (1s, 2s, 4s...) until successful.

---

## Technology Stack

- **Runtime:** Node.js (ESM modules)
- **Framework:** Express.js
- **Database:** MongoDB (Distributed Connections)
- **Queue:** Custom MongoDB Persistent Queue
- **Authentication:** JWT (jsonwebtoken)
- **Container:** Docker & Docker Compose
- **Inter-service:** HTTP REST API

---

## Prerequisites

- Node.js v18+
- npm v9+
- Docker & Docker Compose
- MongoDB 7+ (Atlas or Local)

---

## Installation & Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd Distributed-Cloud-File-Storage-System
```

### 2. Install Dependencies

```bash
cd user-service && npm install && cd ..
cd file-service && npm install && cd ..
```

### 3. Environment Configuration

The system includes **Smart Fallback Logic**. If you don't define specific Primary/Backup URIs, it automatically derives them from your legacy connection string.

**Recommended `.env.development.local` (File-Service):**

```env
FILE_SERVICE_PORT=5501
DB_URI_PRIMARY=mongodb+srv://...@cluster.mongodb.net/cloud-storage-file-primary
DB_URI_BACKUP=mongodb+srv://...@cluster.mongodb.net/cloud-storage-file-backup
FILE_BACKUP_MODE=async
```

---

## Running the Services

### Local Development (Recommended)

```bash
# Terminal 1: User Service
cd user-service
npm run dev

# Terminal 2: File Service
cd file-service
npm run dev
```

### Health Checks

Verify the distributed system status:

```bash
curl http://localhost:5501/api/health
```

**Response:**

```json
{
  "status": "UP",
  "database": {
    "primary": "connected",
    "backup": "connected"
  }
}
```

---

## API Documentation (Swagger)

Interactive API documentation is available when running in development mode.

- **User-Service Docs:** `http://localhost:5500/api-docs`
- **File-Service Docs:** `http://localhost:5501/api-docs`

Use these interfaces to visualize the API schema and test endpoints directly from the browser.

---

## Automated Testing

The project includes a comprehensive suite of **Integration Tests** using `Jest` and `Supertest`.

### 1. Run Tests

```bash
# Run User-Service Tests (Auth, Registration)
cd user-service
npm test

# Run File-Service Tests (Upload, Async Backup)
cd file-service
npm test
```

### 2. Test Coverage

- **Authentication:** Registration, Login, Token Verificaion.
- **File Operations:** Uploads, Metadata retrieval, Health checks.
- **Reliability:** Verifies that async background workers successfully process backup jobs.

---

## Version History

- **v1.3.0** (Current) - **Developer Experience Update**
  - Added **Swagger/OpenAPI Documentation** for both services.
  - Implemented **Automated Integration Tests** (Jest/Supertest).
  - Improved `EADDRINUSE` handling for cleaner test runs.
- **v1.2.0** - **Reliability Update**
  - Added **Persistent Backup Queue** (MongoDB-backed).
  - Implemented **Fault Tolerance** with automatic retries.
  - Refactored Database Architecture to use **Primary/Backup connections**.
  - Added **Smart Config Fallback** for backward compatibility.
- **v1.0.0** (January 2024) - Initial microservices release
  - Split monolith into User-Service and File-Service
  - JWT authentication
  - 48-hour file TTL
