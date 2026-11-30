const API_URL = import.meta.env.VITE_API_URL;
const DEV_USER_TOKEN = import.meta.env.DEV
    ? import.meta.env.VITE_DEV_USER_TOKEN
    : undefined;
const DEV_ADMIN_TOKEN = import.meta.env.DEV
    ? import.meta.env.VITE_DEV_ADMIN_TOKEN
    : undefined;

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {},
    token: string | undefined = DEV_USER_TOKEN,
): Promise<T> {
    if (!API_URL) {
        throw new Error("VITE_API_URL is not configured");
    }

    if (!token) {
        throw new Error(
            import.meta.env.DEV
                ? "VITE_DEV_USER_TOKEN is not configured"
                : "Production authentication is not configured",
        );
    }

    const headers = new Headers(options.headers);

    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${token}`);

    if (
        options.body !== undefined &&
        options.body !== null &&
        !(typeof FormData !== "undefined" && options.body instanceof FormData) &&
        !headers.has("Content-Type")
    ) {
        headers.set("Content-Type", "application/json");
    }

    const url = `${API_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

    const response = await fetch(url, {
        ...options,
        headers,
    });

    let data: unknown;

    if (response.status !== 204) {
        const contentType = response.headers.get("content-type") ?? "";

        if (contentType.includes("application/json")) {
            data = await response.json();
        } else {
            data = await response.text();
        }
    }

    if (!response.ok) {
        const message =
            typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
                ? data.message
                : `Request failed: ${response.status} ${response.statusText}`;

        throw new Error(message);
    }

    return data as T;
}

export async function adminApiRequest<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    if (!DEV_ADMIN_TOKEN) {
        throw new Error(
            import.meta.env.DEV
                ? "VITE_DEV_ADMIN_TOKEN is not configured"
                : "Production administrator authentication is not configured",
        );
    }

    return apiRequest<T>(path, options, DEV_ADMIN_TOKEN);
}