import type { NextFunction, Request, Response } from "express";
import type { QueryResultRow } from "pg";
import env from "../config/env";
import pool from "../db/pool";
import type { UserRole } from "../types/auth";

interface UserRow extends QueryResultRow {
    id: string;
    name: string;
    role: UserRole;
    calorie_limit: number;
}

const tokenToUserId = new Map<string, string>([
    [env.auth.userToken, env.auth.userId],
    [env.auth.adminToken, env.auth.adminId],
]);

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> {
    const match = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i);
    const token = match?.[1];
    const userId = token ? tokenToUserId.get(token) : undefined;

    if (!userId) {
        res.set("WWW-Authenticate", "Bearer").status(401).json({
            error: "Unauthorized",
            message: "A valid Bearer token is required",
        });
        return;
    }

    try {
        const result = await pool.query<UserRow>(
            `SELECT id, name, role, calorie_limit
             FROM users
             WHERE id = $1;`,
            [userId],
        );
        const user = result.rows[0];

        if (!user) {
            res.set("WWW-Authenticate", "Bearer").status(401).json({
                error: "Unauthorized",
                message: "A valid Bearer token is required",
            });
            return;
        }

        req.user = {
            id: user.id,
            name: user.name,
            role: user.role,
            calorieLimit: user.calorie_limit,
        };
        next();
    } catch (error) {
        next(error);
    }
}
