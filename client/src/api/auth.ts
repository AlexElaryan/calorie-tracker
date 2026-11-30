import { apiRequest } from "./client";
import type { AuthUser } from "../types/auth";

interface AuthResponse {
    user: AuthUser;
}

export async function getCurrentUser(): Promise<AuthUser> {
    const response = await apiRequest<AuthResponse>("/api/auth/me");

    return response.user;
}
