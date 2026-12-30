import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";

const router = express.Router();

// Requiring strings also blocks NoSQL injection such as { "email": { "$gt": "" } }.
const email = z.string("Email is required.").trim().toLowerCase().pipe(z.email("Enter a valid email."));

const signupSchema = z.object({
    name: z.string("Name is required.").trim().min(1, "Name is required.").max(80, "Name is too long."),
    email,
    role: z.string("Role must be text.").trim().max(80, "Role is too long.").default(""),
    password: z
        .string("Password is required.")
        .min(8, "Password must be at least 8 characters.")
        // bcrypt ignores everything after 72 bytes.
        .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long."),
});

const loginSchema = z.object({ email, password: z.string("Password is required.") });

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    role: user.role,
    email: user.email,
    createdAt: user.createdAt,
});

const signToken = (user) =>
    jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post(
    "/signup",
    asyncHandler(async (req, res) => {
        const { password, ...profile } = signupSchema.parse(req.body);
        try {
            const user = await User.create({
                ...profile,
                password: await bcrypt.hash(password, 10),
            });
            res.status(201).json({ token: signToken(user), user: publicUser(user) });
        } catch (err) {
            // Rely on the unique index: checking first would leave a race.
            if (err.code === 11000) {
                throw new HttpError(409, "Email already in use. Please sign in instead.");
            }
            throw err;
        }
    })
);

router.post(
    "/login",
    asyncHandler(async (req, res) => {
        const { email, password } = loginSchema.parse(req.body);
        const user = await User.findOne({ email });
        if (!user?.password || !(await bcrypt.compare(password, user.password))) {
            throw new HttpError(401, "Invalid email or password.");
        }
        res.json({ token: signToken(user), user: publicUser(user) });
    })
);

router.get(
    "/profile",
    requireAuth,
    asyncHandler(async (req, res) => {
        const user = await User.findById(req.user.id);
        if (!user) throw new HttpError(401, "Please sign in again.");
        res.json({ user: publicUser(user) });
    })
);

export default router;
