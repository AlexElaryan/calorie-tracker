import { adminApiRequest } from "./client";
import type { FoodEntry, FoodEntryUser } from "../types/foodEntry";
import type { UserRole } from "../types/auth";
import { getMealForDate } from "../utils/foodEntries";

export interface AdminUser extends FoodEntryUser {
  role: UserRole;
  calorieLimit: number;
}

export interface AdminFoodEntryFilters {
  userId?: string;
  from?: string;
  to?: string;
  search?: string;
  page: number;
  pageSize: number;
}

export interface AdminFoodEntryInput {
  userId: string;
  foodName: string;
  calories: number;
  consumedAt: Date;
}

export interface AdminFoodEntryUpdate {
  userId?: string;
  foodName?: string;
  calories?: number;
  consumedAt?: Date;
}

export interface AdminFoodEntriesPage {
  entries: FoodEntry[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminReportPeriod {
  from: string;
  to: string;
  totalCalories: number;
  entryCount: number;
  activeUsers: number;
  averageCaloriesPerUser: number;
}

export interface AdminReportMetricChange {
  absolute: number;
  percentage: number | null;
}

export interface AdminReportDailyStat {
  date: string;
  totalCalories: number;
  entryCount: number;
  activeUsers: number;
}

export interface AdminReportUserStat {
  userId: string;
  userName: string;
  totalCalories: number;
  averageDailyCalories: number;
  entryCount: number;
}

export interface AdminReportsResponse {
  timezone: string;
  periods: {
    current: AdminReportPeriod;
    previous: AdminReportPeriod;
    changes: {
      totalCalories: AdminReportMetricChange;
      entryCount: AdminReportMetricChange;
      activeUsers: AdminReportMetricChange;
      averageCaloriesPerUser: AdminReportMetricChange;
    };
  };
  daily: AdminReportDailyStat[];
  users: AdminReportUserStat[];
  regularUserCount: number;
  overallAverageDailyCaloriesPerUser: number;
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

interface AdminFoodEntriesResponse {
  entries: FoodEntryResponse[];
  pagination: AdminFoodEntriesPage["pagination"];
}

interface FoodEntryResult {
  entry: FoodEntryResponse;
}

interface AdminUsersResponse {
  users: AdminUser[];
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

function serializeInput(input: AdminFoodEntryInput): string {
  return JSON.stringify({
    userId: input.userId,
    foodName: input.foodName,
    calories: input.calories,
    consumedAt: input.consumedAt.toISOString(),
  });
}

export async function getAllFoodEntries(
  filters: AdminFoodEntryFilters,
): Promise<AdminFoodEntriesPage> {
  const params = new URLSearchParams({
    page: String(filters.page),
    pageSize: String(filters.pageSize),
  });
  if (filters.userId) params.set("userId", filters.userId);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.from || filters.to) {
    params.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  if (filters.search) params.set("search", filters.search);

  const response = await adminApiRequest<AdminFoodEntriesResponse>(
    `/api/admin/food-entries?${params.toString()}`,
  );
  return {
    entries: response.entries.map(toFoodEntry),
    pagination: response.pagination,
  };
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const response = await adminApiRequest<AdminUsersResponse>("/api/admin/users");
  return response.users;
}

export async function getAdminReports(
  signal?: AbortSignal,
): Promise<AdminReportsResponse> {
  const params = new URLSearchParams({
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return adminApiRequest<AdminReportsResponse>(
    `/api/admin/reports?${params.toString()}`,
    { signal },
  );
}

export async function createAdminFoodEntry(
  input: AdminFoodEntryInput,
): Promise<FoodEntry> {
  const response = await adminApiRequest<FoodEntryResult>(
    "/api/admin/food-entries",
    {
      method: "POST",
      body: serializeInput(input),
    },
  );
  return toFoodEntry(response.entry);
}

export async function updateAdminFoodEntry(
  id: string,
  input: AdminFoodEntryUpdate,
): Promise<FoodEntry> {
  const body: {
    userId?: string;
    foodName?: string;
    calories?: number;
    consumedAt?: string;
  } = {};
  if (input.userId !== undefined) body.userId = input.userId;
  if (input.foodName !== undefined) body.foodName = input.foodName;
  if (input.calories !== undefined) body.calories = input.calories;
  if (input.consumedAt !== undefined) {
    body.consumedAt = input.consumedAt.toISOString();
  }

  const response = await adminApiRequest<FoodEntryResult>(
    `/api/admin/food-entries/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
  return toFoodEntry(response.entry);
}

export async function deleteAdminFoodEntry(id: string): Promise<void> {
  await adminApiRequest<void>(
    `/api/admin/food-entries/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
