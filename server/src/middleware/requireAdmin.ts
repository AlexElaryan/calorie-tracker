import type { NextFunction, Request, Response } from "express";

export function requireAdmin(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    if (!req.user) {
        res.set("WWW-Authenticate", "Bearer").status(401).json({
            error: "Unauthorized",
            message: "Authentication is required",
        });
        return;
    }

    if (req.user.role !== "admin") {
        res.status(403).json({
            error: "Forbidden",
            message: "Administrator access is required",
        });
        return;
    }

    next();
}
