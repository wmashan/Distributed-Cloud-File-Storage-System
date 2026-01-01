import express from 'express';
import User from '../models/user.model.js';

const userRouter = express.Router();

userRouter.post('/', async (req, res, next) => {
    try {
        const { username } = req.body;
        const newUser = await User.create({ username });
        res.status(201).json({
            message: "User created",
            api_key: newUser.api_key 
        });
    } catch (error) {
        next(error);
    }
});

export default userRouter;