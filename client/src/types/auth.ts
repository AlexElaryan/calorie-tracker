export type UserRole = "user" | "admin";

export interface AuthUser {
    id: string;
    name: string;
    role: UserRole;
    calorieLimit: number;
}