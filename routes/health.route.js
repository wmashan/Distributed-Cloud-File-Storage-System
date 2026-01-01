import express from 'express';
import mongoose from 'mongoose';
const healthRouter = express.Router();

healthRouter.get('/', async (req, res) => {
    const healthStatus = {
        status: 'UP',
        timestamp: new Date(),
        services: {
            database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
            uptime: Math.floor(process.uptime()) + 's'
        }
    };

    // If DB is down, return 503 Service Unavailable so the Watchdog knows there's a problem
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json(healthStatus);
    }

    res.status(200).json(healthStatus);
});

export default healthRouter;