import express from "express";
import { PORT } from "./configs/env.config.js";
import connectToDatabase from "./database/mongodb.database.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import fileRouter from "./routes/file.route.js";
import userRouter from "./routes/user.route.js";
import healthRouter from "./routes/health.route.js";
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

//Routes
app.use("/api/file", fileRouter);
app.use("/api/user", userRouter);
app.use("/api/health", healthRouter);

// Error Middleware
app.use(errorMiddleware);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await connectToDatabase();
});
