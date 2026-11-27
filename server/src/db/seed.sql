INSERT INTO users (id, name, role, calorie_limit)
VALUES
    ('11111111-1111-4111-8111-111111111111', 'Demo User', 'user', 2100),
    ('22222222-2222-4222-8222-222222222222', 'Demo Admin', 'admin', 2100)
ON CONFLICT (id) DO NOTHING;
