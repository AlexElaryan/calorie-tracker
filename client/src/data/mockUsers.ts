import type { FoodEntryUser } from "../types/foodEntry";

export const currentMockUser: FoodEntryUser = {
  id: "user-alex-morgan",
  name: "Alex Morgan",
};

export const jordanMockUser: FoodEntryUser = {
  id: "user-jordan-lee",
  name: "Jordan Lee",
};

export const samiraMockUser: FoodEntryUser = {
  id: "user-samira-patel",
  name: "Samira Patel",
};

export const mockUsers: FoodEntryUser[] = [
  currentMockUser,
  jordanMockUser,
  samiraMockUser,
];
