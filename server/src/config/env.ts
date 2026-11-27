import dotenv from "dotenv";

dotenv.config();

const required = (key: string): string => {
    const value = process.env[key]?.trim();
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
};

const portValue = required("PORT");
const port = Number(portValue);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
}

const auth = {
    userId: required("AUTH_USER_ID"),
    adminId: required("AUTH_ADMIN_ID"),
    userToken: required("AUTH_USER_TOKEN"),
    adminToken: required("AUTH_ADMIN_TOKEN"),
};

if (auth.userToken === auth.adminToken) {
    throw new Error("AUTH_USER_TOKEN and AUTH_ADMIN_TOKEN must be different");
}

const env = {
    port,
    databaseUrl: required("DATABASE_URL"),
    auth,
};

export default env;
