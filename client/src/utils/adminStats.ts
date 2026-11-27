import type { FoodEntry } from "../types/foodEntry";

export interface DailyEntryCount {
  date: Date;
  count: number;
  period: "previous" | "current";
}

export interface AdminReportStats {
  currentWeekEntryCount: number;
  previousWeekEntryCount: number;
  percentageChange: number | null;
  averageCaloriesPerUser: number;
  activeUserCount: number;
  dailyActivity: DailyEntryCount[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getAdminReportStats(
  entries: FoodEntry[],
  now: Date = new Date(),
): AdminReportStats {
  const today = startOfDay(now);
  const currentStart = new Date(today);
  currentStart.setDate(currentStart.getDate() - 6);
  const previousStart = new Date(today);
  previousStart.setDate(previousStart.getDate() - 13);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const currentEntries = entries.filter(
    (entry) =>
      entry.createdAt >= currentStart && entry.createdAt < tomorrow,
  );
  const previousEntries = entries.filter(
    (entry) =>
      entry.createdAt >= previousStart && entry.createdAt < currentStart,
  );
  const activeUserIds = new Set(currentEntries.map((entry) => entry.userId));
  const currentCalories = currentEntries.reduce(
    (total, entry) => total + entry.calories,
    0,
  );

  const dailyActivity: DailyEntryCount[] = Array.from(
    { length: 14 },
    (_, index) => {
      const date = new Date(previousStart);
      date.setDate(previousStart.getDate() + index);
      const dayEnd = new Date(date);
      dayEnd.setDate(dayEnd.getDate() + 1);

      return {
        date,
        count: entries.filter(
          (entry) => entry.createdAt >= date && entry.createdAt < dayEnd,
        ).length,
        period: index < 7 ? "previous" : "current",
      };
    },
  );

  return {
    currentWeekEntryCount: currentEntries.length,
    previousWeekEntryCount: previousEntries.length,
    percentageChange:
      previousEntries.length === 0
        ? null
        : ((currentEntries.length - previousEntries.length) /
            previousEntries.length) *
          100,
    averageCaloriesPerUser:
      activeUserIds.size === 0 ? 0 : currentCalories / activeUserIds.size,
    activeUserCount: activeUserIds.size,
    dailyActivity,
  };
}
