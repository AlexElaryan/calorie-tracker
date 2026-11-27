export type MealType = "Breakfast" | "Lunch" | "Snack" | "Dinner";

export interface FoodEntryUser {
  id: string;
  name: string;
}

export interface FoodEntry {
  id: string;
  userId: string;
  userName: string;
  foodName: string;
  calories: number;
  consumedAt: Date;
  createdAt: Date;
  meal: MealType;
}

export interface FoodEntryDraft {
  foodName: string;
  calories: number;
  consumedAt: Date;
  user: FoodEntryUser;
}
