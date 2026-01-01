import express from 'express';
import { authenticateAPI } from '../middlewares/auth.middleware.js';
// import { uploadFile, getFile } from '../controllers/fileController.js';

const fileRouter = express.Router();

// Protected: Only registered users with API keys can upload
fileRouter.post('/', authenticateAPI, (req, res) => {
    res.send("File upload logic goes here");
});

// Public: Guests use the session_id to download
fileRouter.get('/download/:sessionId', (req, res) => {
    res.send("File download logic goes here");
});

export default fileRouter;