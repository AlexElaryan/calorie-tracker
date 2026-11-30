import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.PORT = "5000";
process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
process.env.AUTH_USER_ID = "11111111-1111-4111-8111-111111111111";
process.env.AUTH_ADMIN_ID = "22222222-2222-4222-8222-222222222222";
process.env.AUTH_USER_TOKEN = "unit-test-user-token";
process.env.AUTH_ADMIN_TOKEN = "unit-test-admin-token";
process.env.FDC_API_KEY = "unit-test-food-data-key";

const originalFetch = globalThis.fetch;
let searchFoods: typeof import("../src/services/usda.service").searchFoods;
let getFoodDetails: typeof import("../src/services/usda.service").getFoodDetails;
let FoodDataServiceError: typeof import("../src/services/usda.service").FoodDataServiceError;

before(async () => {
  const service = await import("../src/services/usda.service");
  searchFoods = service.searchFoods;
  getFoodDetails = service.getFoodDetails;
  FoodDataServiceError = service.FoodDataServiceError;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

after(() => {
  globalThis.fetch = originalFetch;
});

test("normalizes only supported USDA energy units and serving bases", async () => {
  let requestUrl: URL | undefined;
  globalThis.fetch = async (input) => {
    requestUrl = new URL(String(input));
    return new Response(
      JSON.stringify({
        foods: [
          {
            fdcId: 123,
            description: "Apple",
            dataType: "Foundation",
            foodNutrients: [
              { name: "Energy", unitName: "kcal", amount: 52 },
              { name: "Energy", unitName: "kJ", amount: 218 },
            ],
          },
          {
            fdcId: 456,
            description: "Snack bar",
            dataType: "Branded",
            householdServingFullText: "1 bar",
            foodNutrients: [{ name: "Energy", unitName: "kcal", amount: 210 }],
          },
          {
            fdcId: 789,
            description: "Unspecified snack",
            dataType: "Branded",
            foodNutrients: [{ name: "Energy", unitName: "kcal", amount: 90 }],
          },
          { fdcId: "invalid", description: "Invalid", dataType: "Foundation" },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  const foods = await searchFoods("apple");

  assert.equal(requestUrl?.searchParams.get("query"), "apple");
  assert.equal(requestUrl?.searchParams.get("pageSize"), "10");
  assert.equal(foods.length, 3);
  assert.equal(foods[0]?.caloriesPer100g, 52);
  assert.equal(foods[1]?.caloriesPerServing, 210);
  assert.equal(foods[1]?.servingDescription, "1 bar");
  assert.equal(foods[2]?.caloriesPerServing, undefined);
});

test("parses detailed portions and ignores unusable portion weights", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        fdcId: 456,
        description: "Snack bar",
        dataType: "Branded",
        servingSize: 45,
        servingSizeUnit: "g",
        foodNutrients: [
          { nutrient: { name: "Energy", unitName: "kcal" }, amount: 210 },
        ],
        foodPortions: [
          {
            portionDescription: "1 bar",
            gramWeight: 45,
            amount: 1,
            measureUnit: { abbreviation: "bar" },
          },
          { portionDescription: "invalid", gramWeight: 0 },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );

  const food = await getFoodDetails(456);

  assert.equal(food.caloriesPerServing, 210);
  assert.equal(food.servingDescription, "45 g");
  assert.deepEqual(food.portions, [
    { description: "1 bar", gramWeight: 45, amount: 1, unit: "bar" },
  ]);
});

test("returns sanitized rate-limit errors", async () => {
  globalThis.fetch = async () =>
    new Response("rate limit", { status: 429 });

  await assert.rejects(
    searchFoods("apple"),
    (error: unknown) =>
      error instanceof FoodDataServiceError &&
      error.statusCode === 429 &&
      !error.message.includes("unit-test-food-data-key"),
  );
});
