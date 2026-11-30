import { apiRequest } from "./client";

export interface FoodSearchResult {
  fdcId: number;
  description: string;
  dataType: string;
  brandOwner?: string;
  caloriesPer100g?: number;
  caloriesPerServing?: number;
  servingSize?: number;
  servingSizeUnit?: string;
  servingDescription?: string;
}

export interface FoodPortion {
  description: string;
  gramWeight: number;
  amount?: number;
  unit?: string;
}

export interface FoodDetails extends FoodSearchResult {
  portions: FoodPortion[];
}

interface FoodSearchResponse {
  foods: FoodSearchResult[];
}

interface FoodDetailsResponse {
  food: FoodDetails;
}

export async function searchFoods(
  query: string,
  signal?: AbortSignal,
): Promise<FoodSearchResult[]> {
  const searchQuery = query.trim();
  if (Array.from(searchQuery).length < 2) {
    throw new Error("Enter at least two characters to search foods");
  }

  const params = new URLSearchParams({ query: searchQuery });
  const response = await apiRequest<FoodSearchResponse>(
    `/api/foods/search?${params.toString()}`,
    { signal },
  );
  return response.foods;
}

export async function getFoodDetails(
  fdcId: number,
  signal?: AbortSignal,
): Promise<FoodDetails> {
  if (!Number.isSafeInteger(fdcId) || fdcId <= 0) {
    throw new Error("FDC ID must be a positive integer");
  }

  const response = await apiRequest<FoodDetailsResponse>(
    `/api/foods/${fdcId}`,
    { signal },
  );
  return response.food;
}
