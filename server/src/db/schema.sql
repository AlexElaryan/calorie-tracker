CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    calorie_limit INTEGER NOT NULL DEFAULT 2100 CHECK (calorie_limit > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS food_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id),
    food_name TEXT NOT NULL CHECK (length(trim(food_name)) > 0),
    calories NUMERIC NOT NULL CHECK (calories > 0),
    consumed_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS food_entries_user_consumed_at_idx
    ON food_entries (user_id, consumed_at);

CREATE INDEX IF NOT EXISTS food_entries_created_at_idx
    ON food_entries (created_at);