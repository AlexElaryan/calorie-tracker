import type { FoodEntry, MealType } from "../types/foodEntry";

export interface ExceededCalorieDay {
  date: string;
  calories: number;
}

export function localDateKey(date: Date): string | null {
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDateKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return localDateKey(date) === value;
}

export function filterFoodEntries(
  entries: FoodEntry[],
  startDate: string,
  endDate: string,
): FoodEntry[] {
  if (
    (startDate && !isValidDateKey(startDate)) ||
    (endDate && !isValidDateKey(endDate)) ||
    (startDate && endDate && startDate > endDate)
  ) {
    return [];
  }

  return entries
    .filter((entry) => {
      const entryDate = localDateKey(entry.consumedAt);
      return (
        entryDate !== null &&
        (!startDate || entryDate >= startDate) &&
        (!endDate || entryDate <= endDate)
      );
    })
    .sort(
      (first, second) =>
        second.consumedAt.getTime() - first.consumedAt.getTime(),
    );
}

export function getCalorieSummaryEntries(
  entries: FoodEntry[],
  startDate: string,
  endDate: string,
  today: string,
): FoodEntry[] {
  if (startDate || endDate) {
    return filterFoodEntries(entries, startDate, endDate);
  }
  return filterFoodEntries(entries, today, today);
}

export function getMealForDate(date: Date): MealType {
  const hour = date.getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 15) return "Lunch";
  if (hour < 18) return "Snack";
  return "Dinner";
}

export function getExceededCalorieDays(
  entries: FoodEntry[],
  calorieLimit: number,
): ExceededCalorieDay[] {
  if (!Number.isFinite(calorieLimit) || calorieLimit <= 0) return [];

  const dailyCalories = new Map<string, number>();
  for (const entry of entries) {
    const date = localDateKey(entry.consumedAt);
    if (date) {
      dailyCalories.set(date, (dailyCalories.get(date) ?? 0) + entry.calories);
    }
  }

  return [...dailyCalories]
    .filter(([, calories]) => calories >= calorieLimit)
    .map(([date, calories]) => ({ date, calories }))
    .sort((first, second) => first.date.localeCompare(second.date));
}
