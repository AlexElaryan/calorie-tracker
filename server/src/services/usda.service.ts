import env from "../config/env";

const USDA_API_BASE = "https://api.nal.usda.gov/fdc/v1";
const SEARCH_RESULT_LIMIT = 10;

export class FoodDataServiceError extends Error {
    constructor(
        message: string,
        readonly statusCode: number,
    ) {
        super(message);
        this.name = "FoodDataServiceError";
    }
}

export interface FoodSearchResult {
    fdcId: number;
    description: string;
    dataType: string;
    brandOwner?: string;
    caloriesPer100g?: number;
    caloriesPerServing?: number;
    servingSize?: number;
    servingSizeUnit?: string;
    servingDescription?: string;
}

export interface FoodPortion {
    description: string;
    gramWeight: number;
    amount?: number;
    unit?: string;
}

export interface FoodDetails extends FoodSearchResult {
    portions: FoodPortion[];
}

interface AbridgedFoodNutrient {
    name?: string;
    nutrientName?: string;
    unitName?: string;
    amount?: number;
    value?: number;
}

interface SearchFood {
    fdcId: number;
    description: string;
    dataType: string;
    brandOwner?: string;
    servingSize?: number;
    servingSizeUnit?: string;
    householdServingFullText?: string;
    foodNutrients: AbridgedFoodNutrient[];
}

interface DetailedNutrient {
    name?: string;
    unitName?: string;
    amount?: number;
}

interface DetailedFood extends SearchFood {
    foodNutrients: DetailedNutrient[];
    foodPortions: FoodPortion[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonEmptyString(value: unknown): string | undefined {
    return typeof value === "string" && value.trim()
        ? value.trim()
        : undefined;
}

function readFiniteNumber(value: unknown): number | undefined {
    return typeof value === "number" && Number.isFinite(value)
        ? value
        : undefined;
}

function parseAbridgedNutrient(value: unknown): AbridgedFoodNutrient | null {
    if (!isRecord(value)) return null;
    const name =
        readNonEmptyString(value.name) ??
        readNonEmptyString(value.nutrientName);
    const unitName = readNonEmptyString(value.unitName);
    const amount =
        readFiniteNumber(value.amount) ?? readFiniteNumber(value.value);
    return {
        ...(name ? { name } : {}),
        ...(unitName ? { unitName } : {}),
        ...(amount !== undefined ? { amount } : {}),
    };
}

function parseDetailedNutrient(value: unknown): DetailedNutrient | null {
    if (!isRecord(value) || !isRecord(value.nutrient)) return null;
    const name = readNonEmptyString(value.nutrient.name);
    const unitName = readNonEmptyString(value.nutrient.unitName);
    const amount = readFiniteNumber(value.amount);
    return {
        ...(name ? { name } : {}),
        ...(unitName ? { unitName } : {}),
        ...(amount !== undefined ? { amount } : {}),
    };
}

function parsePortion(value: unknown): FoodPortion | null {
    if (!isRecord(value)) return null;
    const description = readNonEmptyString(value.portionDescription);
    const gramWeight = readFiniteNumber(value.gramWeight);
    if (!description || gramWeight === undefined || gramWeight <= 0) return null;

    const measureUnit = isRecord(value.measureUnit)
        ? readNonEmptyString(value.measureUnit.abbreviation)
        : undefined;
    const amount = readFiniteNumber(value.amount);

    return {
        description,
        gramWeight,
        ...(amount !== undefined && amount > 0 ? { amount } : {}),
        ...(measureUnit ? { unit: measureUnit } : {}),
    };
}

function parseSearchFood(value: unknown): SearchFood | null {
    if (!isRecord(value)) return null;
    const fdcId = readFiniteNumber(value.fdcId);
    const description = readNonEmptyString(value.description);
    const dataType = readNonEmptyString(value.dataType);
    if (
        fdcId === undefined ||
        !Number.isSafeInteger(fdcId) ||
        fdcId <= 0 ||
        !description ||
        !dataType
    ) {
        return null;
    }

    const nutrients = Array.isArray(value.foodNutrients)
        ? value.foodNutrients
              .map(parseAbridgedNutrient)
              .filter((nutrient): nutrient is AbridgedFoodNutrient => nutrient !== null)
        : [];
    const servingSize = readFiniteNumber(value.servingSize);
    const brandOwner = readNonEmptyString(value.brandOwner);
    const servingSizeUnit = readNonEmptyString(value.servingSizeUnit);
    const householdServingFullText = readNonEmptyString(
        value.householdServingFullText,
    );

    return {
        fdcId,
        description,
        dataType,
        foodNutrients: nutrients,
        ...(brandOwner ? { brandOwner } : {}),
        ...(servingSize !== undefined && servingSize > 0 ? { servingSize } : {}),
        ...(servingSizeUnit ? { servingSizeUnit } : {}),
        ...(householdServingFullText ? { householdServingFullText } : {}),
    };
}

function parseDetailedFood(value: unknown): DetailedFood | null {
    const parsed = parseSearchFood(value);
    if (!parsed || !isRecord(value)) return null;

    const nutrients = Array.isArray(value.foodNutrients)
        ? value.foodNutrients
              .map(parseDetailedNutrient)
              .filter((nutrient): nutrient is DetailedNutrient => nutrient !== null)
        : [];
    const portions = Array.isArray(value.foodPortions)
        ? value.foodPortions
              .map(parsePortion)
              .filter((portion): portion is FoodPortion => portion !== null)
        : [];

    return { ...parsed, foodNutrients: nutrients, foodPortions: portions };
}

function energyInKilocalories(
    nutrients: Array<AbridgedFoodNutrient | DetailedNutrient>,
): number | undefined {
    const energy = nutrients.find(
        (nutrient) =>
            nutrient.name?.trim().toLowerCase() === "energy" &&
            nutrient.unitName?.trim().toLowerCase() === "kcal" &&
            nutrient.amount !== undefined &&
            nutrient.amount >= 0,
    );
    return energy?.amount;
}

function isGenericDataType(dataType: string): boolean {
    return ["Foundation", "SR Legacy", "Survey (FNDDS)"].includes(dataType);
}

function servingDescription(food: SearchFood): string | undefined {
    if (food.householdServingFullText) return food.householdServingFullText;
    if (food.servingSize && food.servingSizeUnit) {
        return `${food.servingSize} ${food.servingSizeUnit}`;
    }
    return undefined;
}

function normalizeSearchFood(food: SearchFood): FoodSearchResult {
    const energy = energyInKilocalories(food.foodNutrients);
    const branded = food.dataType === "Branded";
    const description = servingDescription(food);
    const canDescribeServing = Boolean(description);

    return {
        fdcId: food.fdcId,
        description: food.description,
        dataType: food.dataType,
        ...(food.brandOwner ? { brandOwner: food.brandOwner } : {}),
        ...(branded && canDescribeServing && energy !== undefined
            ? { caloriesPerServing: energy }
            : {}),
        ...(!branded && isGenericDataType(food.dataType) && energy !== undefined
            ? { caloriesPer100g: energy }
            : {}),
        ...(food.servingSize !== undefined ? { servingSize: food.servingSize } : {}),
        ...(food.servingSizeUnit ? { servingSizeUnit: food.servingSizeUnit } : {}),
        ...(description ? { servingDescription: description } : {}),
    };
}

async function requestUsda<T>(
    path: string,
    parameters: URLSearchParams,
    parse: (value: unknown) => T | null,
): Promise<T> {
    if (!env.fdcApiKey) {
        throw new FoodDataServiceError(
            "Food data search is not configured on the server",
            503,
        );
    }

    parameters.set("api_key", env.fdcApiKey);
    let response: Response;
    try {
        response = await fetch(`${USDA_API_BASE}${path}?${parameters.toString()}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(10_000),
        });
    } catch {
        throw new FoodDataServiceError(
            "Food data service is currently unavailable",
            502,
        );
    }

    if (response.status === 429) {
        throw new FoodDataServiceError(
            "Food data service rate limit reached. Please try again later",
            429,
        );
    }
    if (response.status === 404) {
        throw new FoodDataServiceError("Food was not found", 404);
    }
    if (!response.ok) {
        throw new FoodDataServiceError(
            "Food data service request failed",
            502,
        );
    }

    let responseBody: unknown;
    try {
        responseBody = await response.json();
    } catch {
        throw new FoodDataServiceError(
            "Food data service returned an invalid response",
            502,
        );
    }

    const parsed = parse(responseBody);
    if (parsed === null) {
        throw new FoodDataServiceError(
            "Food data service returned an invalid response",
            502,
        );
    }
    return parsed;
}

export async function searchFoods(query: string): Promise<FoodSearchResult[]> {
    const parameters = new URLSearchParams({
        query,
        pageSize: String(SEARCH_RESULT_LIMIT),
    });

    return requestUsda("/foods/search", parameters, (value) => {
        if (!isRecord(value) || !Array.isArray(value.foods)) return null;
        return value.foods
            .map(parseSearchFood)
            .filter((food): food is SearchFood => food !== null)
            .map(normalizeSearchFood);
    });
}

export async function getFoodDetails(fdcId: number): Promise<FoodDetails> {
    const food = await requestUsda(
        `/food/${fdcId}`,
        new URLSearchParams(),
        (value) => parseDetailedFood(value),
    );

    const energy = energyInKilocalories(food.foodNutrients);
    const branded = food.dataType === "Branded";
    const description = servingDescription(food);
    const hasServingDescription = Boolean(description);

    return {
        fdcId: food.fdcId,
        description: food.description,
        dataType: food.dataType,
        portions: food.foodPortions,
        ...(food.brandOwner ? { brandOwner: food.brandOwner } : {}),
        ...(branded && hasServingDescription && energy !== undefined
            ? { caloriesPerServing: energy }
            : {}),
        ...(!branded && isGenericDataType(food.dataType) && energy !== undefined
            ? { caloriesPer100g: energy }
            : {}),
        ...(food.servingSize !== undefined ? { servingSize: food.servingSize } : {}),
        ...(food.servingSizeUnit ? { servingSizeUnit: food.servingSizeUnit } : {}),
        ...(description ? { servingDescription: description } : {}),
    };
}
