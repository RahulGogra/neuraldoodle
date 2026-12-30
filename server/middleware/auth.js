import jwt from "jsonwebtoken";

function readUser(req) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return null;
    try {
        return jwt.verify(header.slice("Bearer ".length), process.env.JWT_SECRET);
    } catch {
        return null;
    }
}

export function requireAuth(req, res, next) {
    req.user = readUser(req);
    if (!req.user) {
        return res.status(401).json({ error: "Please sign in again." });
    }
    next();
}

/** For routes that are public but show more to the owner. */
export function optionalAuth(req, res, next) {
    req.user = readUser(req);
    next();
}
