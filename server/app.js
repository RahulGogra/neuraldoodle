import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import modelRoutes from "./routes/model.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const DEFAULT_ORIGINS = "http://localhost:3000,https://neuraldoodle.vercel.app";

/** Builds the app without a port or database, so tests can run it directly. */
export function createApp({ authRateLimit = 20 } = {}) {
    const app = express();
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
        .split(",")
        .map((origin) => origin.trim());

    // Render terminates TLS one proxy in front of us; needed for real client IPs.
    app.set("trust proxy", 1);
    app.use(helmet());
    app.use(cors({ origin: allowedOrigins }));
    // Models hold about 10 KB of JSON per training image.
    app.use(express.json({ limit: "10mb" }));

    app.get("/", (req, res) => res.json({ status: "ok" }));

    // Slows down password guessing.
    app.use(
        ["/api/login", "/api/signup"],
        rateLimit({
            windowMs: 15 * 60 * 1000,
            limit: authRateLimit,
            standardHeaders: true,
            legacyHeaders: false,
            message: { error: "Too many attempts. Try again in 15 minutes." },
        })
    );
    app.use("/api", authRoutes);
    app.use("/api/model", modelRoutes);

    app.use(notFound);
    app.use(errorHandler);
    return app;
}
