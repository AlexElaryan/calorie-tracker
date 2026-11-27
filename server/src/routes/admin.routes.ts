import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";

const router = Router();

router.get("/check", authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ message: "Administrator access granted" });
});

export default router;
