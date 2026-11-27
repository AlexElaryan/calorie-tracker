export type UserRole = "user" | "admin";

export interface AuthenticatedUser {
    id: string;
    name: string;
    role: UserRole;
    calorieLimit: number;
}
