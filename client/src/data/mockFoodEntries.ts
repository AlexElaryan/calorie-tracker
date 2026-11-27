import type { FoodEntry } from "../types/foodEntry";
import { currentMockUser } from "./mockUsers";

function daysAgoAt(daysAgo: number, hour: number, minute: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function createEntry(
  id: string,
  foodName: string,
  calories: number,
  daysAgo: number,
  hour: number,
  minute: number,
  meal: FoodEntry["meal"],
): FoodEntry {
  const consumedAt = daysAgoAt(daysAgo, hour, minute);
  return {
    id,
    userId: currentMockUser.id,
    userName: currentMockUser.name,
    foodName,
    calories,
    consumedAt,
    createdAt: consumedAt,
    meal,
  };
}

export const mockFoodEntries: FoodEntry[] = [
  createEntry("entry-1", "Greek yogurt & oats", 310, 0, 8, 15, "Breakfast"),
  createEntry("entry-2", "Banana", 105, 1, 8, 42, "Breakfast"),
  createEntry("entry-3", "Chicken avocado salad", 485, 0, 12, 35, "Lunch"),
  createEntry("entry-4", "Almond butter toast", 245, 2, 15, 10, "Snack"),
  createEntry("entry-5", "Salmon with quinoa", 590, 0, 18, 45, "Dinner"),
  createEntry("entry-6", "Roasted broccoli", 85, 0, 18, 48, "Dinner"),
];
