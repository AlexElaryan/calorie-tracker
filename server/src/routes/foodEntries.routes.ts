import { Router } from "express";
import type { QueryResultRow } from "pg";
import { authenticate } from "../middleware/authenticate";
import pool from "../db/pool";
import type { AuthenticatedUser } from "../types/auth";

interface FoodEntryRow extends QueryResultRow {
    id: string;
    user_id: string;
    user_name: string;
    food_name: string;
    calories: string | number;
    consumed_at: Date | string;
    created_at: Date | string;
}

interface FoodEntryInput {
    foodName: string;
    calories: number;
    consumedAt: Date;
}

const router = Router();
const allowedFields = new Set(["foodName", "calories", "consumedAt"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestampPattern =
    /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function containsOnlyAllowedFields(body: Record<string, unknown>): boolean {
    return Object.keys(body).every((field) => allowedFields.has(field));
}

function parseConsumedAt(value: unknown): Date | null {
    if (typeof value !== "string") return null;
    const match = timestampPattern.exec(value);
    const consumedAt = new Date(value);

    if (!match || Number.isNaN(consumedAt.getTime())) return null;

    const calendarDate = new Date(0);
    calendarDate.setUTCHours(0, 0, 0, 0);
    calendarDate.setUTCFullYear(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );

    if (
        calendarDate.getUTCFullYear() !== Number(match[1]) ||
        calendarDate.getUTCMonth() !== Number(match[2]) - 1 ||
        calendarDate.getUTCDate() !== Number(match[3])
    ) {
        return null;
    }

    return consumedAt;
}

function parseFoodEntryInput(
    body: Record<string, unknown>,
    requireAll: true,
): { input: FoodEntryInput } | { error: string };
function parseFoodEntryInput(
    body: Record<string, unknown>,
    requireAll: false,
): { input: Partial<FoodEntryInput> } | { error: string };
function parseFoodEntryInput(
    body: Record<string, unknown>,
    requireAll: boolean,
): { input: FoodEntryInput | Partial<FoodEntryInput> } | { error: string } {
    if (!containsOnlyAllowedFields(body)) {
        return { error: "Only foodName, calories, and consumedAt are allowed" };
    }

    const input: Partial<FoodEntryInput> = {};

    if (requireAll || Object.hasOwn(body, "foodName")) {
        if (typeof body.foodName !== "string" || !body.foodName.trim()) {
            return { error: "Food name must not be empty" };
        }
        input.foodName = body.foodName.trim();
    }

    if (requireAll || Object.hasOwn(body, "calories")) {
        if (
            typeof body.calories !== "number" ||
            !Number.isFinite(body.calories) ||
            body.calories <= 0
        ) {
            return { error: "Calories must be a positive number" };
        }
        input.calories = body.calories;
    }

    if (requireAll || Object.hasOwn(body, "consumedAt")) {
        const consumedAt = parseConsumedAt(body.consumedAt);
        if (!consumedAt) {
            return { error: "Consumption date must be a valid ISO timestamp" };
        }
        input.consumedAt = consumedAt;
    }

    if (!requireAll && Object.keys(body).length === 0) {
        return { error: "At least one field must be provided" };
    }

    if (requireAll) {
        if (
            input.foodName === undefined ||
            input.calories === undefined ||
            input.consumedAt === undefined
        ) {
            return { error: "Food name, calories, and consumedAt are required" };
        }
        return {
            input: {
                foodName: input.foodName,
                calories: input.calories,
                consumedAt: input.consumedAt,
            },
        };
    }

    return { input };
}

function serializeFoodEntry(row: FoodEntryRow) {
    return {
        id: row.id,
        userId: row.user_id,
        userName: row.user_name,
        foodName: row.food_name,
        calories: Number(row.calories),
        consumedAt: new Date(row.consumed_at).toISOString(),
        createdAt: new Date(row.created_at).toISOString(),
    };
}

function reportDatabaseError(message: string, error: unknown): void {
    console.error(message, error);
}

function getAuthenticatedUser(
    req: Parameters<typeof authenticate>[0],
    res: Parameters<typeof authenticate>[1],
): AuthenticatedUser | null {
    if (!req.user) {
        res.status(401).json({
            error: "Unauthorized",
            message: "A valid Bearer token is required",
        });
        return null;
    }

    return req.user;
}

router.get("/", authenticate, async (req, res) => {
    const user = getAuthenticatedUser(req, res);
    if (!user) return;

    try {
        const result = await pool.query<FoodEntryRow>(
            `SELECT entry.id, entry.user_id, user_record.name AS user_name,
                    entry.food_name, entry.calories, entry.consumed_at,
                    entry.created_at
             FROM food_entries AS entry
             JOIN users AS user_record ON user_record.id = entry.user_id
             WHERE entry.user_id = $1
             ORDER BY entry.consumed_at DESC, entry.created_at DESC, entry.id DESC;`,
            [user.id],
        );

        res.status(200).json({ entries: result.rows.map(serializeFoodEntry) });
    } catch (error) {
        reportDatabaseError("Failed to retrieve food entries", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to retrieve food entries",
        });
    }
});

router.post("/", authenticate, async (req, res) => {
    const user = getAuthenticatedUser(req, res);
    if (!user) return;

    const body: unknown = req.body;
    if (!isRecord(body)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid request body" });
        return;
    }

    const parsed = parseFoodEntryInput(body, true);
    if ("error" in parsed) {
        res.status(400).json({
            error: "Bad Request",
            message: parsed.error,
        });
        return;
    }

    const { foodName, calories, consumedAt } = parsed.input;

    try {
        const result = await pool.query<FoodEntryRow>(
            `WITH inserted AS (
                 INSERT INTO food_entries (user_id, food_name, calories, consumed_at)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id, user_id, food_name, calories, consumed_at, created_at
             )
             SELECT inserted.id, inserted.user_id, user_record.name AS user_name,
                    inserted.food_name, inserted.calories, inserted.consumed_at,
                    inserted.created_at
             FROM inserted
             JOIN users AS user_record ON user_record.id = inserted.user_id;`,
            [user.id, foodName, calories, consumedAt],
        );

        const row = result.rows[0];
        if (!row) throw new Error("Insert returned no food entry");
        res.status(201).json({ entry: serializeFoodEntry(row) });
    } catch (error) {
        reportDatabaseError("Failed to create food entry", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to create food entry",
        });
    }
});

router.patch("/:id", authenticate, async (req, res) => {
    const user = getAuthenticatedUser(req, res);
    if (!user) return;

    const entryId = req.params.id;
    if (typeof entryId !== "string" || !uuidPattern.test(entryId)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid food entry ID" });
        return;
    }

    const body: unknown = req.body;
    if (!isRecord(body)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid request body" });
        return;
    }

    const parsed = parseFoodEntryInput(body, false);
    if ("error" in parsed) {
        res.status(400).json({
            error: "Bad Request",
            message: parsed.error,
        });
        return;
    }

    const fields: string[] = [];
    const values: Array<string | number | Date> = [];
    if (parsed.input.foodName !== undefined) {
        fields.push(`food_name = $${values.length + 1}`);
        values.push(parsed.input.foodName);
    }
    if (parsed.input.calories !== undefined) {
        fields.push(`calories = $${values.length + 1}`);
        values.push(parsed.input.calories);
    }
    if (parsed.input.consumedAt !== undefined) {
        fields.push(`consumed_at = $${values.length + 1}`);
        values.push(parsed.input.consumedAt);
    }
    values.push(entryId, user.id);

    try {
        const result = await pool.query<FoodEntryRow>(
            `WITH updated AS (
                 UPDATE food_entries
                 SET ${fields.join(", ")}
                 WHERE id = $${values.length - 1} AND user_id = $${values.length}
                 RETURNING id, user_id, food_name, calories, consumed_at, created_at
             )
             SELECT updated.id, updated.user_id, user_record.name AS user_name,
                    updated.food_name, updated.calories, updated.consumed_at,
                    updated.created_at
             FROM updated
             JOIN users AS user_record ON user_record.id = updated.user_id;`,
            values,
        );
        const row = result.rows[0];

        if (!row) {
            res.status(404).json({
                error: "Not Found",
                message: "Food entry not found",
            });
            return;
        }

        res.status(200).json({ entry: serializeFoodEntry(row) });
    } catch (error) {
        reportDatabaseError("Failed to update food entry", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to update food entry",
        });
    }
});

router.delete("/:id", authenticate, async (req, res) => {
    const user = getAuthenticatedUser(req, res);
    if (!user) return;

    const entryId = req.params.id;
    if (typeof entryId !== "string" || !uuidPattern.test(entryId)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid food entry ID" });
        return;
    }

    try {
        const result = await pool.query(
            `DELETE FROM food_entries
             WHERE id = $1 AND user_id = $2
             RETURNING id;`,
            [entryId, user.id],
        );

        if (!result.rowCount) {
            res.status(404).json({
                error: "Not Found",
                message: "Food entry not found",
            });
            return;
        }

        res.status(204).send();
    } catch (error) {
        reportDatabaseError("Failed to delete food entry", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to delete food entry",
        });
    }
});

export default router;
