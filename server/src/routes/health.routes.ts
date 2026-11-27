import { Router } from "express";
import pool from "../db/pool";

const router = Router();

router.get("/", (_req, res) => {
    res.status(200).json({ status: 200, message: "Server is running!" });
});

router.get("/db", async (_req, res) => {
    try {
        await pool.query("SELECT 1;");
        return res.status(200).json({
            status: "ok",
            message: "PostgreSQL connection successful",
        });
    } catch (error) {
        console.error("Database health check failed:", error);
        return res.status(503).json({
            status: "error",
            message: "Database connection failed",
        });
    }
});

export default router;
