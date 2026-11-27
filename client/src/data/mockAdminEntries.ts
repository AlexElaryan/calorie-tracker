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
  { id: "admin-entry-02", userId: jordanMockUser.id, foodName: "Lentil soup", calories: 455, daysAgo: 0, hour: 12, minute: 20, meal: "Lunch" },
  { id: "admin-entry-03", userId: samiraMockUser.id, foodName: "Apple and almonds", calories: 240, daysAgo: 1, hour: 15, minute: 5, meal: "Snack" },
  { id: "admin-entry-04", userId: currentMockUser.id, foodName: "Grilled chicken bowl", calories: 610, daysAgo: 2, hour: 18, minute: 30, meal: "Dinner" },
  { id: "admin-entry-05", userId: jordanMockUser.id, foodName: "Avocado toast", calories: 390, daysAgo: 3, hour: 9, minute: 0, meal: "Breakfast" },
  { id: "admin-entry-06", userId: samiraMockUser.id, foodName: "Tofu stir-fry", calories: 525, daysAgo: 4, hour: 19, minute: 15, meal: "Dinner" },
  { id: "admin-entry-07", userId: currentMockUser.id, foodName: "Cottage cheese", calories: 180, daysAgo: 5, hour: 14, minute: 10, meal: "Snack" },
  { id: "admin-entry-08", userId: jordanMockUser.id, foodName: "Turkey sandwich", calories: 480, daysAgo: 6, hour: 12, minute: 45, meal: "Lunch" },
  { id: "admin-entry-09", userId: currentMockUser.id, foodName: "Egg and spinach wrap", calories: 350, daysAgo: 7, hour: 8, minute: 40, meal: "Breakfast" },
  { id: "admin-entry-10", userId: jordanMockUser.id, foodName: "Salmon salad", calories: 570, daysAgo: 8, hour: 13, minute: 0, meal: "Lunch" },
  { id: "admin-entry-11", userId: samiraMockUser.id, foodName: "Mango smoothie", calories: 285, daysAgo: 9, hour: 10, minute: 15, meal: "Breakfast" },
  { id: "admin-entry-12", userId: currentMockUser.id, foodName: "Beef and vegetable bowl", calories: 640, daysAgo: 10, hour: 19, minute: 5, meal: "Dinner" },
  { id: "admin-entry-13", userId: jordanMockUser.id, foodName: "Peanut butter toast", calories: 310, daysAgo: 11, hour: 15, minute: 30, meal: "Snack" },
  { id: "admin-entry-14", userId: samiraMockUser.id, foodName: "Chickpea curry", calories: 545, daysAgo: 13, hour: 18, minute: 20, meal: "Dinner" },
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
