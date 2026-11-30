const API_URL = import.meta.env.VITE_API_URL;
const DEV_USER_TOKEN = import.meta.env.DEV
    ? import.meta.env.VITE_DEV_USER_TOKEN
    : undefined;

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    if (!API_URL) {
        throw new Error("VITE_API_URL is not configured");
    }

    if (!DEV_USER_TOKEN) {
        throw new Error(
            import.meta.env.DEV
                ? "VITE_DEV_USER_TOKEN is not configured"
                : "Production authentication is not configured",
        );
    }

    const headers = new Headers(options.headers);

    headers.set("Accept", "application/json");
    headers.set("Authorization", `Bearer ${DEV_USER_TOKEN}`);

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
