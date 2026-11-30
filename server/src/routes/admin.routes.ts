import { Router } from "express";
import type { QueryResultRow } from "pg";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";
import pool from "../db/pool";
import type { UserRole } from "../types/auth";
import type { AdminReportsResponse } from "../types/adminReports";
import { DEFAULT_TIME_ZONE, isValidTimeZone } from "../utils/timeZone";

interface FoodEntryRow extends QueryResultRow {
    id: string;
    user_id: string;
    user_name: string;
    food_name: string;
    calories: string | number;
    consumed_at: Date | string;
    created_at: Date | string;
}

interface AdminUserRow extends QueryResultRow {
    id: string;
    name: string;
    role: UserRole;
    calorie_limit: number;
}

interface AdminFoodEntryInput {
    foodName: string;
    calories: number;
    consumedAt: Date;
    userId?: string;
}

interface AdminReportsRow extends QueryResultRow {
    report: AdminReportsResponse;
}

const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestampPattern =
    /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const allowedEntryFields = new Set([
    "userId",
    "foodName",
    "calories",
    "consumedAt",
]);

const router = Router();

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readQueryString(value: unknown): string | null | undefined {
    if (value === undefined) return undefined;
    return typeof value === "string" ? value.trim() : null;
}

function parseIntegerQuery(
    value: unknown,
    defaultValue: number,
    minimum: number,
    maximum: number,
): number | null {
    const raw = readQueryString(value);
    if (raw === undefined || raw === "") return defaultValue;
    if (raw === null) return null;
    if (!/^\d+$/.test(raw)) return null;
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) && parsed >= minimum && parsed <= maximum
        ? parsed
        : null;
}

function isValidDate(value: string): boolean {
    if (!datePattern.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value
    );
}

function parseConsumedAt(value: unknown): Date | null {
    if (typeof value !== "string") return null;
    const match = timestampPattern.exec(value);
    const date = new Date(value);
    if (!match || Number.isNaN(date.getTime())) return null;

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

    return date;
}

function parseEntryInput(
    body: Record<string, unknown>,
    requireAll: true,
): { input: Required<AdminFoodEntryInput> } | { error: string };
function parseEntryInput(
    body: Record<string, unknown>,
    requireAll: false,
): { input: Partial<AdminFoodEntryInput> } | { error: string };
function parseEntryInput(
    body: Record<string, unknown>,
    requireAll: boolean,
): { input: Required<AdminFoodEntryInput> | Partial<AdminFoodEntryInput> } | { error: string } {
    if (!Object.keys(body).every((field) => allowedEntryFields.has(field))) {
        return { error: "Request contains unsupported fields" };
    }

    const input: Partial<AdminFoodEntryInput> = {};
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
    if (Object.hasOwn(body, "userId")) {
        if (typeof body.userId !== "string" || !uuidPattern.test(body.userId)) {
            return { error: "A valid userId is required" };
        }
        input.userId = body.userId;
    }

    if (requireAll) {
        if (
            input.userId === undefined ||
            input.foodName === undefined ||
            input.calories === undefined ||
            input.consumedAt === undefined
        ) {
            return { error: "userId, foodName, calories, and consumedAt are required" };
        }
        return {
            input: {
                userId: input.userId,
                foodName: input.foodName,
                calories: input.calories,
                consumedAt: input.consumedAt,
            },
        };
    }

    if (Object.keys(body).length === 0) {
        return { error: "At least one field must be provided" };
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

router.get("/check", authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ message: "Administrator access granted" });
});

router.get("/reports", authenticate, requireAdmin, async (req, res) => {
    const rawTimeZone = readQueryString(req.query.timezone);
    if (
        rawTimeZone === null ||
        (rawTimeZone !== undefined &&
            (!rawTimeZone ||
                rawTimeZone.length > 100 ||
                !isValidTimeZone(rawTimeZone)))
    ) {
        res.status(400).json({
            error: "Bad Request",
            message: "timezone must be a valid IANA timezone identifier",
        });
        return;
    }

    const timeZone = rawTimeZone ?? DEFAULT_TIME_ZONE;

    try {
        const result = await pool.query<AdminReportsRow>(
            `WITH parameters AS (
                 SELECT $1::text AS timezone,
                        (CURRENT_TIMESTAMP AT TIME ZONE $1::text)::date AS local_today
             ),
             bounds AS (
                 SELECT timezone,
                        local_today,
                        local_today - 6 AS current_from,
                        local_today - 13 AS previous_from,
                        (local_today - 6)::timestamp AT TIME ZONE timezone
                            AS current_start,
                        (local_today + 1)::timestamp AT TIME ZONE timezone
                            AS current_end,
                        (local_today - 13)::timestamp AT TIME ZONE timezone
                            AS previous_start
                 FROM parameters
             ),
             period_windows AS (
                 SELECT 'current'::text AS period,
                        current_from AS from_date,
                        local_today AS to_date,
                        current_start AS start_at,
                        current_end AS end_at
                 FROM bounds
                 UNION ALL
                 SELECT 'previous',
                        previous_from,
                        current_from - 1,
                        previous_start,
                        current_start
                 FROM bounds
             ),
             report_entries AS (
                 SELECT entry.id,
                        entry.user_id,
                        entry.calories,
                        entry.created_at
                 FROM food_entries AS entry
                 JOIN users AS regular_user
                   ON regular_user.id = entry.user_id
                  AND regular_user.role = 'user'
                 CROSS JOIN bounds
                 WHERE entry.created_at >= bounds.previous_start
                   AND entry.created_at < bounds.current_end
             ),
             regular_user_count AS (
                 SELECT COUNT(*)::numeric AS user_count
                 FROM users
                 WHERE role = 'user'
             ),
             period_stats AS (
                 SELECT report_window.period,
                        report_window.from_date,
                        report_window.to_date,
                        COALESCE(SUM(entry.calories), 0)::numeric AS total_calories,
                        COUNT(entry.id)::integer AS entry_count,
                        COUNT(DISTINCT entry.user_id)::integer AS active_users,
                        COALESCE(
                            SUM(entry.calories) /
                                NULLIF(
                                    (SELECT user_count FROM regular_user_count),
                                    0
                                ),
                            0
                        )::numeric AS average_calories_per_user
                 FROM period_windows AS report_window
                 LEFT JOIN report_entries AS entry
                   ON entry.created_at >= report_window.start_at
                  AND entry.created_at < report_window.end_at
                 GROUP BY report_window.period,
                          report_window.from_date,
                          report_window.to_date,
                          report_window.start_at,
                          report_window.end_at
             ),
             current_summary AS (
                 SELECT *
                 FROM period_stats
                 WHERE period = 'current'
             ),
             previous_summary AS (
                 SELECT *
                 FROM period_stats
                 WHERE period = 'previous'
             ),
             user_stats AS (
                 SELECT regular_user.id AS user_id,
                        regular_user.name AS user_name,
                        COALESCE(SUM(entry.calories), 0)::numeric AS total_calories,
                        (
                            COALESCE(SUM(entry.calories), 0) / 7
                        )::numeric AS average_daily_calories,
                        COUNT(entry.id)::integer AS entry_count
                 FROM users AS regular_user
                 CROSS JOIN bounds
                 LEFT JOIN report_entries AS entry
                   ON entry.user_id = regular_user.id
                  AND entry.created_at >= bounds.current_start
                  AND entry.created_at < bounds.current_end
                 WHERE regular_user.role = 'user'
                 GROUP BY regular_user.id, regular_user.name
             ),
             calendar_days AS (
                 SELECT day_series.report_day::date AS report_date,
                        bounds.timezone
                 FROM bounds
                 CROSS JOIN LATERAL generate_series(
                     bounds.current_from::timestamp,
                     bounds.local_today::timestamp,
                     INTERVAL '1 day'
                 ) AS day_series(report_day)
             ),
             daily_stats AS (
                 SELECT calendar.report_date,
                        COALESCE(SUM(entry.calories), 0)::numeric AS total_calories,
                        COUNT(entry.id)::integer AS entry_count,
                        COUNT(DISTINCT entry.user_id)::integer AS active_users
                 FROM calendar_days AS calendar
                 LEFT JOIN report_entries AS entry
                   ON entry.created_at >=
                      (calendar.report_date::timestamp AT TIME ZONE calendar.timezone)
                  AND entry.created_at <
                      ((calendar.report_date + 1)::timestamp AT TIME ZONE calendar.timezone)
                 GROUP BY calendar.report_date
             )
             SELECT jsonb_build_object(
                 'timezone', bounds.timezone,
                 'periods', jsonb_build_object(
                     'current', jsonb_build_object(
                         'from', current_summary.from_date,
                         'to', current_summary.to_date,
                         'totalCalories', current_summary.total_calories,
                         'entryCount', current_summary.entry_count,
                         'activeUsers', current_summary.active_users,
                         'averageCaloriesPerUser',
                             current_summary.average_calories_per_user
                     ),
                     'previous', jsonb_build_object(
                         'from', previous_summary.from_date,
                         'to', previous_summary.to_date,
                         'totalCalories', previous_summary.total_calories,
                         'entryCount', previous_summary.entry_count,
                         'activeUsers', previous_summary.active_users,
                         'averageCaloriesPerUser',
                             previous_summary.average_calories_per_user
                     ),
                     'changes', jsonb_build_object(
                         'totalCalories', jsonb_build_object(
                             'absolute',
                                 current_summary.total_calories -
                                     previous_summary.total_calories,
                             'percentage',
                                 CASE
                                     WHEN previous_summary.total_calories = 0 THEN NULL
                                     ELSE ROUND(
                                         (
                                             (current_summary.total_calories -
                                                 previous_summary.total_calories) /
                                             previous_summary.total_calories
                                         ) * 100,
                                         2
                                     )
                                 END
                         ),
                         'entryCount', jsonb_build_object(
                             'absolute',
                                 current_summary.entry_count -
                                     previous_summary.entry_count,
                             'percentage',
                                 CASE
                                     WHEN previous_summary.entry_count = 0 THEN NULL
                                     ELSE ROUND(
                                         (
                                             (current_summary.entry_count -
                                                 previous_summary.entry_count)::numeric /
                                             previous_summary.entry_count
                                         ) * 100,
                                         2
                                     )
                                 END
                         ),
                         'activeUsers', jsonb_build_object(
                             'absolute',
                                 current_summary.active_users -
                                     previous_summary.active_users,
                             'percentage',
                                 CASE
                                     WHEN previous_summary.active_users = 0 THEN NULL
                                     ELSE ROUND(
                                         (
                                             (current_summary.active_users -
                                                 previous_summary.active_users)::numeric /
                                             previous_summary.active_users
                                         ) * 100,
                                         2
                                     )
                                 END
                         ),
                         'averageCaloriesPerUser', jsonb_build_object(
                             'absolute',
                                 current_summary.average_calories_per_user -
                                     previous_summary.average_calories_per_user,
                             'percentage',
                                 CASE
                                     WHEN previous_summary.average_calories_per_user = 0 THEN NULL
                                     ELSE ROUND(
                                         (
                                             (current_summary.average_calories_per_user -
                                                 previous_summary.average_calories_per_user) /
                                             previous_summary.average_calories_per_user
                                         ) * 100,
                                         2
                                     )
                                 END
                         )
                     )
                 ),
                 'daily', COALESCE(
                     (
                         SELECT jsonb_agg(
                             jsonb_build_object(
                                 'date', daily.report_date,
                                 'totalCalories', daily.total_calories,
                                 'entryCount', daily.entry_count,
                                 'activeUsers', daily.active_users
                             )
                             ORDER BY daily.report_date
                         )
                         FROM daily_stats AS daily
                     ),
                     '[]'::jsonb
                 ),
                 'users', COALESCE(
                     (
                         SELECT jsonb_agg(
                             jsonb_build_object(
                                 'userId', user_stat.user_id,
                                 'userName', user_stat.user_name,
                                 'totalCalories', user_stat.total_calories,
                                 'averageDailyCalories',
                                     user_stat.average_daily_calories,
                                 'entryCount', user_stat.entry_count
                             )
                             ORDER BY user_stat.average_daily_calories DESC,
                                      user_stat.total_calories DESC,
                                      user_stat.user_name ASC,
                                      user_stat.user_id ASC
                         )
                         FROM user_stats AS user_stat
                     ),
                     '[]'::jsonb
                 ),
                 'regularUserCount',
                     (SELECT COUNT(*)::integer FROM user_stats),
                 'overallAverageDailyCaloriesPerUser',
                     COALESCE(
                         (SELECT AVG(average_daily_calories) FROM user_stats),
                         0
                     )
             ) AS report
             FROM bounds
             CROSS JOIN current_summary
             CROSS JOIN previous_summary;`,
            [timeZone],
        );
        const report = result.rows[0]?.report;
        if (!report) throw new Error("Report query returned no result");
        res.status(200).json(report);
    } catch (error) {
        reportDatabaseError("Failed to retrieve admin reports", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to retrieve admin reports",
        });
    }
});

router.get("/users", authenticate, requireAdmin, async (_req, res) => {
    try {
        const result = await pool.query<AdminUserRow>(
            `SELECT id, name, role, calorie_limit
             FROM users
             ORDER BY name ASC, id ASC;`,
        );
        res.status(200).json({
            users: result.rows.map((user) => ({
                id: user.id,
                name: user.name,
                role: user.role,
                calorieLimit: user.calorie_limit,
            })),
        });
    } catch (error) {
        reportDatabaseError("Failed to retrieve admin users", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to retrieve users",
        });
    }
});

router.get("/food-entries", authenticate, requireAdmin, async (req, res) => {
    const userId = readQueryString(req.query.userId);
    const from = readQueryString(req.query.from);
    const to = readQueryString(req.query.to);
    const rawSearch = readQueryString(req.query.search);
    const rawTimeZone = readQueryString(req.query.timezone);
    const timeZone = rawTimeZone || DEFAULT_TIME_ZONE;
    const search = rawSearch?.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
    const page = parseIntegerQuery(req.query.page, 1, 1, 1_000_000);
    const pageSize = parseIntegerQuery(req.query.pageSize, 20, 1, 100);

    if (
        userId === null ||
        from === null ||
        to === null ||
        rawSearch === null ||
        rawTimeZone === null ||
        (userId && !uuidPattern.test(userId)) ||
        (from && !isValidDate(from)) ||
        (to && !isValidDate(to)) ||
        (from && to && from > to) ||
        (rawSearch !== undefined && rawSearch.length > 100) ||
        (rawTimeZone !== undefined &&
            (!rawTimeZone ||
                rawTimeZone.length > 100 ||
                !isValidTimeZone(rawTimeZone))) ||
        page === null ||
        pageSize === null
    ) {
        res.status(400).json({
            error: "Bad Request",
            message: "One or more food-entry filters are invalid",
        });
        return;
    }

    const conditions: string[] = [];
    const values: Array<string | number> = [];
    if (userId) {
        values.push(userId);
        conditions.push(`entry.user_id = $${values.length}`);
    }
    if (from) {
        values.push(from, timeZone);
        conditions.push(
            `entry.consumed_at >= ($${values.length - 1}::date::timestamp AT TIME ZONE $${values.length})`,
        );
    }
    if (to) {
        values.push(to, timeZone);
        conditions.push(
            `entry.consumed_at < (($${values.length - 1}::date + 1)::timestamp AT TIME ZONE $${values.length})`,
        );
    }
    if (search) {
        const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
        values.push(`%${escapedSearch}%`);
        conditions.push(
            `(entry.food_name ILIKE $${values.length} ESCAPE E'\\\\' OR user_record.name ILIKE $${values.length} ESCAPE E'\\\\')`,
        );
    }
    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    try {
        const countResult = await pool.query<{ total: string | number }>(
            `SELECT COUNT(*) AS total
             FROM food_entries AS entry
             JOIN users AS user_record ON user_record.id = entry.user_id
             ${whereClause};`,
            values,
        );
        const total = Number(countResult.rows[0]?.total ?? 0);
        const offset = (page - 1) * pageSize;
        const result = await pool.query<FoodEntryRow>(
            `SELECT entry.id, entry.user_id, user_record.name AS user_name,
                    entry.food_name, entry.calories, entry.consumed_at,
                    entry.created_at
             FROM food_entries AS entry
             JOIN users AS user_record ON user_record.id = entry.user_id
             ${whereClause}
             ORDER BY entry.consumed_at DESC, entry.created_at DESC, entry.id DESC
             LIMIT $${values.length + 1} OFFSET $${values.length + 2};`,
            [...values, pageSize, offset],
        );

        res.status(200).json({
            entries: result.rows.map(serializeFoodEntry),
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        });
    } catch (error) {
        reportDatabaseError("Failed to retrieve admin food entries", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to retrieve food entries",
        });
    }
});

router.post("/food-entries", authenticate, requireAdmin, async (req, res) => {
    const body: unknown = req.body;
    if (!isRecord(body)) {
        res.status(400).json({ error: "Bad Request", message: "Invalid request body" });
        return;
    }

    const parsed = parseEntryInput(body, true);
    if ("error" in parsed) {
        res.status(400).json({ error: "Bad Request", message: parsed.error });
        return;
    }
    const { userId, foodName, calories, consumedAt } = parsed.input;

    try {
        const userResult = await pool.query<{ id: string }>(
            "SELECT id FROM users WHERE id = $1;",
            [userId],
        );
        if (!userResult.rows[0]) {
            res.status(404).json({ error: "Not Found", message: "User not found" });
            return;
        }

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
            [userId, foodName, calories, consumedAt],
        );
        const row = result.rows[0];
        if (!row) throw new Error("Insert returned no food entry");
        res.status(201).json({ entry: serializeFoodEntry(row) });
    } catch (error) {
        reportDatabaseError("Failed to create admin food entry", error);
        res.status(500).json({
            error: "Internal Server Error",
            message: "Unable to create food entry",
        });
    }
});

router.patch(
    "/food-entries/:id",
    authenticate,
    requireAdmin,
    async (req, res) => {
        const id = req.params.id;
        if (typeof id !== "string" || !uuidPattern.test(id)) {
            res.status(400).json({
                error: "Bad Request",
                message: "Invalid food entry ID",
            });
            return;
        }

        const body: unknown = req.body;
        if (!isRecord(body)) {
            res.status(400).json({
                error: "Bad Request",
                message: "Invalid request body",
            });
            return;
        }
        const parsed = parseEntryInput(body, false);
        if ("error" in parsed) {
            res.status(400).json({ error: "Bad Request", message: parsed.error });
            return;
        }

        const fields: string[] = [];
        const values: Array<string | number | Date> = [];
        if (parsed.input.userId !== undefined) {
            fields.push(`user_id = $${values.length + 1}`);
            values.push(parsed.input.userId);
        }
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
        values.push(id);

        try {
            if (parsed.input.userId !== undefined) {
                const userResult = await pool.query<{ id: string }>(
                    "SELECT id FROM users WHERE id = $1;",
                    [parsed.input.userId],
                );
                if (!userResult.rows[0]) {
                    res.status(404).json({
                        error: "Not Found",
                        message: "User not found",
                    });
                    return;
                }
            }

            const result = await pool.query<FoodEntryRow>(
                `WITH updated AS (
                     UPDATE food_entries
                     SET ${fields.join(", ")}
                     WHERE id = $${values.length}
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
            reportDatabaseError("Failed to update admin food entry", error);
            res.status(500).json({
                error: "Internal Server Error",
                message: "Unable to update food entry",
            });
        }
    },
);

router.delete(
    "/food-entries/:id",
    authenticate,
    requireAdmin,
    async (req, res) => {
        const id = req.params.id;
        if (typeof id !== "string" || !uuidPattern.test(id)) {
            res.status(400).json({
                error: "Bad Request",
                message: "Invalid food entry ID",
            });
            return;
        }

        try {
            const result = await pool.query(
                `DELETE FROM food_entries
                 WHERE id = $1
                 RETURNING id;`,
                [id],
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
            reportDatabaseError("Failed to delete admin food entry", error);
            res.status(500).json({
                error: "Internal Server Error",
                message: "Unable to delete food entry",
            });
        }
    },
);

export default router;
