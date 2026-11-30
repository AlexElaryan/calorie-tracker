import { describe, expect, it } from "vitest";
import type { FoodEntry } from "../types/foodEntry";
import {
  getCalorieSummaryEntries,
  filterFoodEntries,
  getExceededCalorieDays,
  getMealForDate,
  localDateKey,
} from "./foodEntries";

function entry(id: string, consumedAt: Date, calories = 100): FoodEntry {
  return {
    id,
    userId: "user-1",
    userName: "Test User",
    foodName: `Food ${id}`,
    calories,
    consumedAt,
    createdAt: consumedAt,
    meal: getMealForDate(consumedAt),
  };
}

describe("food entry date and calorie helpers", () => {
  it("filters inclusively by local calendar date and sorts newest first", () => {
    const entries = [
      entry("older", new Date(2024, 1, 1, 8)),
      entry("newer", new Date(2024, 1, 2, 20)),
      entry("outside", new Date(2024, 1, 3, 0)),
    ];

    expect(
      filterFoodEntries(entries, "2024-02-01", "2024-02-02").map(({ id }) => id),
    ).toEqual(["newer", "older"]);
  });

  it("rejects impossible dates and reversed ranges", () => {
    const entries = [entry("one", new Date(2024, 1, 1))];

    expect(filterFoodEntries(entries, "2024-02-30", "")).toEqual([]);
    expect(filterFoodEntries(entries, "2024-02-02", "2024-02-01")).toEqual([]);
  });

  it("uses today's entries by default and the selected dates when filtered", () => {
    const entries = [
      entry("yesterday", new Date(2024, 1, 1, 23)),
      entry("today", new Date(2024, 1, 2, 8)),
      entry("tomorrow", new Date(2024, 1, 3, 0)),
    ];

    expect(
      getCalorieSummaryEntries(entries, "", "", "2024-02-02").map(
        ({ id }) => id,
      ),
    ).toEqual(["today"]);
    expect(
      getCalorieSummaryEntries(
        entries,
        "2024-02-01",
        "2024-02-03",
        "2024-02-02",
      ).map(({ id }) => id),
    ).toEqual(["tomorrow", "today", "yesterday"]);
  });

  it("groups calorie totals by local date and includes the exact limit", () => {
    const entries = [
      entry("breakfast", new Date(2024, 1, 1, 8), 450),
      entry("lunch", new Date(2024, 1, 1, 12), 550),
      entry("next-day", new Date(2024, 1, 2, 8), 999),
    ];

    expect(getExceededCalorieDays(entries, 1000)).toEqual([
      { date: "2024-02-01", calories: 1000 },
    ]);
  });

  it("ignores invalid calorie limits and invalid dates", () => {
    const invalidDate = entry("invalid", new Date(Number.NaN), 1200);

    expect(getExceededCalorieDays([invalidDate], 1000)).toEqual([]);
    expect(getExceededCalorieDays([invalidDate], 0)).toEqual([]);
    expect(localDateKey(invalidDate.consumedAt)).toBeNull();
  });

  it("assigns meals at each local-time boundary", () => {
    expect(getMealForDate(new Date(2024, 1, 1, 10, 59))).toBe("Breakfast");
    expect(getMealForDate(new Date(2024, 1, 1, 11))).toBe("Lunch");
    expect(getMealForDate(new Date(2024, 1, 1, 15))).toBe("Snack");
    expect(getMealForDate(new Date(2024, 1, 1, 18))).toBe("Dinner");
  });
});
