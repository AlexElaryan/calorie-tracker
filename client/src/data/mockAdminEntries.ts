import type { FoodEntry, MealType } from "../types/foodEntry";

import {
  currentMockUser,
  jordanMockUser,
  samiraMockUser,
} from "./mockUsers";

interface MockEntrySeed {
  id: string;
  userId: string;
  foodName: string;
  calories: number;
  daysAgo: number;
  hour: number;
  minute: number;
  meal: MealType;
}

const seeds: MockEntrySeed[] = [
  { id: "admin-entry-01", userId: currentMockUser.id, foodName: "Berry oatmeal", calories: 320, daysAgo: 0, hour: 8, minute: 10, meal: "Breakfast" },
];

function daysAgoAt(daysAgo: number, hour: number, minute: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const usersById = new Map([
  [currentMockUser.id, currentMockUser],
  [jordanMockUser.id, jordanMockUser],
  [samiraMockUser.id, samiraMockUser],
]);

export const mockAdminEntries: FoodEntry[] = seeds.map((seed) => {
  const user = usersById.get(seed.userId);
  if (!user) {
    throw new Error(`Missing mock user for entry ${seed.id}`);
  }

  const consumedAt = daysAgoAt(seed.daysAgo, seed.hour, seed.minute);
  return {
    ...seed,
    userId: user.id,
    userName: user.name,
    consumedAt,
    createdAt: consumedAt,
  };
});
