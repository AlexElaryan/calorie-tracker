import { apiRequest } from "./client";
import type { FoodEntry } from "../types/foodEntry";
import { getMealForDate } from "../utils/foodEntries";

export interface FoodEntryInput {
  foodName: string;
  calories: number;
  consumedAt: Date;
}

interface FoodEntryResponse {
  id: string;
  userId: string;
  userName: string;
  foodName: string;
  calories: number;
  consumedAt: string;
  createdAt: string;
}

interface FoodEntriesResponse {
  entries: FoodEntryResponse[];
}

interface FoodEntryResult {
  entry: FoodEntryResponse;
}

function toFoodEntry(response: FoodEntryResponse): FoodEntry {
  const consumedAt = new Date(response.consumedAt);
  return {
    ...response,
    consumedAt,
    createdAt: new Date(response.createdAt),
    meal: getMealForDate(consumedAt),
  };
}

function toRequestBody(input: FoodEntryInput): string {
  return JSON.stringify({
    foodName: input.foodName,
    calories: input.calories,
    consumedAt: input.consumedAt.toISOString(),
  });
}

export async function getFoodEntries(): Promise<FoodEntry[]> {
  const response = await apiRequest<FoodEntriesResponse>("/api/food-entries");
  return response.entries.map(toFoodEntry);
}

export async function createFoodEntry(
  input: FoodEntryInput,
): Promise<FoodEntry> {
  const response = await apiRequest<FoodEntryResult>("/api/food-entries", {
    method: "POST",
    body: toRequestBody(input),
  });
  return toFoodEntry(response.entry);
}

export async function updateFoodEntry(
  id: string,
  input: Partial<FoodEntryInput>,
): Promise<FoodEntry> {
  const body: {
    foodName?: string;
    calories?: number;
    consumedAt?: string;
  } = {};
  if (input.foodName !== undefined) body.foodName = input.foodName;
  if (input.calories !== undefined) body.calories = input.calories;
  if (input.consumedAt !== undefined) {
    body.consumedAt = input.consumedAt.toISOString();
  }

  const response = await apiRequest<FoodEntryResult>(
    `/api/food-entries/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
  return toFoodEntry(response.entry);
}

export async function deleteFoodEntry(id: string): Promise<void> {
  await apiRequest<void>(`/api/food-entries/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
