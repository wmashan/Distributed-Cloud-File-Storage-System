import User from "../models/user.model.js";

export const authenticateAPI = async (req, res, next) => {
    const apiKey = req.headers['x-api-key'];

    if (!apiKey) {
        return res.status(401).json({ error: "API Key is missing" });
    }

    try {
        const user = await User.findOne({ api_key: apiKey });
        if (!user) {
            return res.status(403).json({ error: "Invalid API Key" });
        }

        // Attach user to request for use in controllers
        req.user = user;
        next();
    } catch (error) {
        next(error); // Passes to your error handling middleware
    }
};