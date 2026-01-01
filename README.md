# Distributed Cloud File Storage System

A scalable cloud-based file storage solution with distributed architecture support.

## Prerequisites

Before running this project, ensure you have the following installed:
- Node.js (v14 or higher)
- npm (comes with Node.js)

## Installation

1. Clone the repository and navigate to the project directory
2. Install dependencies:

```bash
npm install
```

## Environment Setup

This project uses environment variables to configure different environments. Copy the example environment file to get started:

```bash
cp .env.example.local .env.development.local
```

### Environment Configuration

The project supports multiple environments through `.env.{ENVIRONMENT}.local` files:

- **Development**: `.env.development.local` - Used for local development
- **Production**: `.env.production.local` - Used for production deployments

Edit your environment file to configure:

```bash
NODE_ENV=development
PORT=5500
DB_URI=mongodb://localhost:27017/cloud-storage
```

Refer to `.env.example.local` for all available environment variables and their defaults.

## Running the Project

### Development Mode

Run the project with automatic restart on file changes using nodemon:

```bash
npm run dev
```

### Production Mode

Run the project in production mode:

```bash
NODE_ENV=production npm start
```

### Standard Start

Start the application normally:

```bash
npm start
```

The application will start on the port specified in your `.env.{NODE_ENV}.local` file (default: 5500).

## Project Structure

```
├── app.js                      # Main application file
├── configs/
│   └── env.config.js          # Environment configuration
├── database/
│   └── mongodb.database.js    # MongoDB connection
├── middlewares/
│   ├── auth.middleware.js     # API key authentication
│   └── error.middleware.js    # Error handling
├── models/
│   ├── user.model.js          # User schema
│   ├── file.model.js          # File schema
│   └── session.model.js       # Session schema
├── routes/
│   ├── user.route.js          # User endpoints
│   └── file.route.js          # File endpoints
├── package.json               # Project dependencies
└── README.md                  # This file
```

## Scripts

- `npm run dev` - Start development server with hot-reload
- `npm start` - Start production server