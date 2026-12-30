import "dotenv/config";
import { createApp } from "./app.js";
import connectDB from "./config/db.js";

for (const key of ["MONGODB_URI", "JWT_SECRET"]) {
    if (!process.env[key]) {
        console.error(`Missing required environment variable: ${key}`);
        process.exit(1);
    }
}

await connectDB();

const PORT = process.env.PORT || 5000;
createApp().listen(PORT, () => console.log(`Server running on port ${PORT}`));
