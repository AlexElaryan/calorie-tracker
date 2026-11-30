import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import {
    FoodDataServiceError,
    getFoodDetails,
    searchFoods,
} from "../services/usda.service";

const router = Router();
const fdcIdPattern = /^[1-9]\d{0,14}$/;

function readSingleQuery(value: unknown): string | null {
    return typeof value === "string" ? value : null;
}

function sendFoodServiceError(error: unknown, res: Parameters<
    Parameters<typeof router.get>[1]
>[1]): void {
    if (error instanceof FoodDataServiceError) {
        res.status(error.statusCode).json({
            error: error.statusCode === 404 ? "Not Found" : "Food Data Service Error",
            message: error.message,
        });
        return;
    }

    console.error("Unexpected food data service error", error);
    res.status(500).json({
        error: "Internal Server Error",
        message: "Unable to retrieve food information",
    });
}

router.get("/search", authenticate, async (req, res) => {
    const rawQuery = readSingleQuery(req.query.query);
    const query = rawQuery?.replace(/[\u0000-\u001f\u007f]/g, " ").trim().replace(/\s+/g, " ");
    const queryLength = query ? Array.from(query).length : 0;
    if (!query || queryLength < 2 || queryLength > 100) {
        res.status(400).json({
            error: "Bad Request",
            message: "Search query must contain between 2 and 100 characters",
        });
        return;
    }

    try {
        const foods = await searchFoods(query);
        res.status(200).json({ foods });
    } catch (error) {
        sendFoodServiceError(error, res);
    }
});

router.get("/:fdcId", authenticate, async (req, res) => {
    const rawFdcId = req.params.fdcId;
    if (
        typeof rawFdcId !== "string" ||
        !fdcIdPattern.test(rawFdcId) ||
        !Number.isSafeInteger(Number(rawFdcId))
    ) {
        res.status(400).json({
            error: "Bad Request",
            message: "FDC ID must be a positive integer",
        });
        return;
    }

    try {
        const food = await getFoodDetails(Number(rawFdcId));
        res.status(200).json({ food });
    } catch (error) {
        sendFoodServiceError(error, res);
    }
});

export default router;
