
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import RestaurantOutlined from "@mui/icons-material/RestaurantOutlined";
import { getFoodDetails, searchFoods } from "../api/foods";
import type { FoodDetails, FoodSearchResult } from "../api/foods";
import type { FoodEntry, FoodEntryDraft, FoodEntryUser } from "../types/foodEntry";

interface FoodEntryDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (draft: FoodEntryDraft) => void | Promise<void>;
  entry?: FoodEntry | null;
  users?: FoodEntryUser[];
  defaultUser?: FoodEntryUser;
}

function toDateTimeInputValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function formatCalories(value: number): string {
  return String(Number(value.toFixed(2)));
}

function calorieBasisLabel(food: FoodSearchResult): string | null {
  if (food.caloriesPer100g !== undefined) {
    return `${food.caloriesPer100g} kcal / 100 g`;
  }
  if (food.caloriesPerServing !== undefined) {
    return `${food.caloriesPerServing} kcal / ${food.servingDescription ?? "serving"}`;
  }
  return null;
}

export default function FoodEntryDialog({
  open,
  onClose,
  onSave,
  entry = null,
  users,
  defaultUser,
}: FoodEntryDialogProps) {
  const [foodName, setFoodName] = useState("");
  const [calories, setCalories] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [userId, setUserId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FoodSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodSearchResult | null>(null);
  const [foodDetails, setFoodDetails] = useState<FoodDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [portionAmount, setPortionAmount] = useState("100");
  const searchCacheRef = useRef(new Map<string, FoodSearchResult[]>());
  const searchSequenceRef = useRef(0);
  const detailsControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;

    detailsControllerRef.current?.abort();
    setFoodName(entry?.foodName ?? "");
    setCalories(entry ? String(entry.calories) : "");
    setDateTime(
      entry
        ? toDateTimeInputValue(entry.consumedAt)
        : toDateTimeInputValue(new Date()),
    );
    setUserId(entry?.userId ?? users?.[0]?.id ?? defaultUser?.id ?? "");
    setSubmitted(false);
    setSubmitError(null);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError(null);
    setSelectedFood(null);
    setFoodDetails(null);
    setDetailsLoading(false);
    setDetailsError(null);
    setPortionAmount("100");

    return () => {
      detailsControllerRef.current?.abort();
    };
  }, [defaultUser, entry, open, users]);

  useEffect(() => {
    const query = searchQuery.trim().replace(/\s+/g, " ");
    const queryLength = Array.from(query).length;
    const sequence = ++searchSequenceRef.current;

    if (!open || queryLength < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    const cacheKey = query.toLowerCase();
    const cachedResults = searchCacheRef.current.get(cacheKey);
    if (cachedResults) {
      setSearchResults(cachedResults);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    setSearchResults([]);
    setSearchError(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const results = await searchFoods(query, controller.signal);
        if (sequence === searchSequenceRef.current) {
          searchCacheRef.current.set(cacheKey, results);
          setSearchResults(results);
        }
      } catch (error) {
        if (!controller.signal.aborted && sequence === searchSequenceRef.current) {
          setSearchError(
            error instanceof Error && error.message.trim()
              ? error.message
              : "Unable to search USDA foods. Please try again.",
          );
        }
      } finally {
        if (sequence === searchSequenceRef.current) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [open, searchQuery]);

  const selectedUser = users
    ? users.find((user) => user.id === userId)
    : defaultUser;
  const parsedCalories = Number(calories);
  const parsedDateTime = dateTime ? new Date(dateTime) : null;
  const foodNameError = submitted && foodName.trim().length === 0;
  const caloriesError =
    submitted &&
    (!calories.trim() ||
      !Number.isFinite(parsedCalories) ||
      parsedCalories <= 0);
  const dateTimeError =
    submitted &&
    (!parsedDateTime || Number.isNaN(parsedDateTime.getTime()));
  const userError = submitted && !selectedUser;
  const hasServingCalories =
    foodDetails?.dataType === "Branded" &&
    foodDetails.caloriesPerServing !== undefined;
  const hasGramCalories = foodDetails?.caloriesPer100g !== undefined;

  function updatePortionAmount(value: string): void {
    setPortionAmount(value);
    const amount = Number(value);
    const caloriesPerUnit = hasServingCalories
      ? foodDetails?.caloriesPerServing
      : foodDetails?.caloriesPer100g;

    if (
      !value.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      caloriesPerUnit === undefined
    ) {
      setCalories("");
      return;
    }

    const totalCalories = hasServingCalories
      ? caloriesPerUnit * amount
      : (caloriesPerUnit * amount) / 100;
    setCalories(formatCalories(totalCalories));
  }

  async function selectFood(food: FoodSearchResult): Promise<void> {
    detailsControllerRef.current?.abort();
    const controller = new AbortController();
    detailsControllerRef.current = controller;
    setSelectedFood(food);
    setFoodName(food.description);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError(null);
    setFoodDetails(null);
    setDetailsError(null);
    setDetailsLoading(true);
    setPortionAmount(food.dataType === "Branded" ? "1" : "100");
    setCalories("");

    try {
      const details = await getFoodDetails(food.fdcId, controller.signal);
      if (controller.signal.aborted) return;
      setFoodDetails(details);

      if (details.dataType === "Branded") {
        if (details.caloriesPerServing !== undefined) {
          setCalories(formatCalories(details.caloriesPerServing));
        }
      } else if (details.caloriesPer100g !== undefined) {
        setCalories(formatCalories(details.caloriesPer100g));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setDetailsError(
          error instanceof Error && error.message.trim()
            ? error.message
            : "Unable to load USDA nutrition details. Enter calories manually.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setDetailsLoading(false);
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (savingRef.current) return;
    setSubmitted(true);

    if (
      foodName.trim().length === 0 ||
      !calories.trim() ||
      !Number.isFinite(parsedCalories) ||
      parsedCalories <= 0 ||
      !parsedDateTime ||
      Number.isNaN(parsedDateTime.getTime()) ||
      !selectedUser
    ) {
      return;
    }

    setSubmitError(null);
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave({
        foodName: foodName.trim(),
        calories: parsedCalories,
        consumedAt: parsedDateTime,
        user: selectedUser,
      });
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error && error.message.trim()
          ? error.message
          : "Unable to save this food entry. Please try again.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!savingRef.current) onClose();
      }}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          sx: {
            borderRadius: 4,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: "0 12px 40px rgba(20, 50, 40, 0.10)",
          }
        },
      }}
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogTitle sx={{ p: 3, pb: 2 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 2.5,
                  bgcolor: "primary.light",
                  color: "primary.dark",
                }}
              >
                <RestaurantOutlined />
              </Box>

              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {entry ? "Edit food entry" : "Add food"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {entry
                    ? "Update this item in your food log"
                    : "Add a new entry to your food log"}
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={() => {
                if (!savingRef.current) onClose();
              }}
              aria-label="Close dialog"
              size="small"
              disabled={saving}
              sx={{ color: "text.secondary" }}
            >
              <CloseOutlined />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 2 }}>
          <Stack spacing={2.5}>
            {submitError && <Alert severity="error">{submitError}</Alert>}
            <Autocomplete<FoodSearchResult, false, false, true>
              freeSolo
              options={
                selectedFood
                  ? [
                      selectedFood,
                      ...searchResults.filter(
                        (food) => food.fdcId !== selectedFood.fdcId,
                      ),
                    ]
                  : searchResults
              }
              value={selectedFood}
              inputValue={foodName}
              loading={searchLoading}
              filterOptions={(options) => options}
              getOptionLabel={(option) =>
                typeof option === "string" ? option : option.description
              }
              isOptionEqualToValue={(option, value) =>
                typeof value !== "string" && option.fdcId === value.fdcId
              }
              loadingText="Searching USDA foods…"
              noOptionsText={
                Array.from(searchQuery.trim()).length < 2
                  ? "Type at least two characters to search"
                  : "No matching USDA foods"
              }
              onInputChange={(_, value, reason) => {
                setFoodName(value);
                if (reason === "input" || reason === "clear") {
                  detailsControllerRef.current?.abort();
                  setSearchQuery(value);
                  setSelectedFood(null);
                  setFoodDetails(null);
                  setDetailsError(null);
                  setDetailsLoading(false);
                  setCalories("");
                }
              }}
              onChange={(_, value) => {
                if (typeof value === "string") {
                  setFoodName(value);
                  setSearchQuery(value);
                  setSelectedFood(null);
                  setFoodDetails(null);
                } else if (value) {
                  void selectFood(value);
                } else {
                  setSelectedFood(null);
                  setFoodDetails(null);
                }
              }}
              renderOption={(props, option) => (
                <li {...props}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2">{option.description}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {[option.brandOwner, option.dataType, calorieBasisLabel(option)]
                        .filter(Boolean)
                        .join(" · ")}
                    </Typography>
                  </Box>
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  autoFocus
                  fullWidth
                  label="Food name"
                  placeholder="Search USDA foods or enter a name"
                  error={Boolean(foodNameError)}
                  helperText={foodNameError ? "Enter a food name." : " "}
                  slotProps={{
                    ...params.slotProps,
                    input: {
                      ...params.slotProps.input,
                      endAdornment: (
                        <>
                          {(searchLoading || detailsLoading) && (
                            <CircularProgress size={18} />
                          )}
                          {params.slotProps.input.endAdornment}
                        </>
                      ),
                    },
                  }}
                />
              )}
            />
            {searchError && <Alert severity="error">{searchError}</Alert>}
            {detailsError && (
              <Alert severity="error">
                {detailsError} You can still enter calories manually.
              </Alert>
            )}
            {foodDetails && hasGramCalories && (
              <TextField
                fullWidth
                label="Amount (g)"
                type="number"
                value={portionAmount}
                onChange={(event) => updatePortionAmount(event.target.value)}
                helperText={`USDA value: ${foodDetails.caloriesPer100g} kcal per 100 g${
                  foodDetails.portions.length
                    ? ` · Portions include ${foodDetails.portions
                        .slice(0, 3)
                        .map((portion) => portion.description)
                        .join(", ")}`
                    : ""
                }`}
                slotProps={{ htmlInput: { min: 0, step: "any" } }}
              />
            )}
            {foodDetails && hasServingCalories && (
              <TextField
                fullWidth
                label="Number of servings"
                type="number"
                value={portionAmount}
                onChange={(event) => updatePortionAmount(event.target.value)}
                helperText={`USDA value: ${foodDetails.caloriesPerServing} kcal per ${
                  foodDetails.servingDescription ?? "serving"
                }`}
                slotProps={{
                  htmlInput: { min: 0, step: "any" },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">servings</InputAdornment>
                    ),
                  },
                }}
              />
            )}
            {foodDetails && !hasGramCalories && !hasServingCalories && (
              <Typography variant="caption" color="text.secondary">
                USDA does not provide a reliable calorie basis for this item.
                Enter calories manually.
              </Typography>
            )}
            {selectedFood && !detailsLoading && !foodDetails && !detailsError && (
              <Typography variant="caption" color="text.secondary">
                USDA nutrition data is unavailable for this item. Enter calories
                manually.
              </Typography>
            )}
            {users && users.length > 0 && (
              <TextField
                select
                fullWidth
                label="User"
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                error={Boolean(userError)}
                helperText={userError ? "Select a user." : " "}
              >
                {users.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.name}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              fullWidth
              label="Calories"
              type="number"
              placeholder="e.g. 310"
              value={calories}
              onChange={(event) => setCalories(event.target.value)}
              error={Boolean(caloriesError)}
              helperText={
                caloriesError ? "Enter a calorie value greater than zero." : " "
              }
              slotProps={{
                htmlInput: {
                  min: 0,
                  step: "any",
                },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Typography variant="body2" color="text.secondary">
                        kcal
                      </Typography>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Typography variant="caption" color="text.secondary">
              Nutrition data: USDA FoodData Central.
            </Typography>

            <Box>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ fontWeight: 700, letterSpacing: "0.08em" }}
              >
                CONSUMPTION DATE & TIME
              </Typography>
              <TextField
                fullWidth
                type="datetime-local"
                margin="normal"
                label="Date and time"
                value={dateTime}
                onChange={(event) => setDateTime(event.target.value)}
                error={Boolean(dateTimeError)}
                helperText={dateTimeError ? "Choose a valid date and time." : " "}
                slotProps={{
                  inputLabel: {
                    shrink: true,
                  },
                }}
              />
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2.5,
            borderTop: "1px solid",
            borderColor: "divider",
            gap: 1,
          }}
        >
          <Button
            onClick={() => {
              if (!savingRef.current) onClose();
            }}
            color="inherit"
            variant="outlined"
            disabled={saving}
            sx={{ borderColor: "divider", borderRadius: 2, px: 2.5 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            type="submit"
            disabled={saving}
            startIcon={
              saving ? <CircularProgress size={16} color="inherit" /> : undefined
            }
            sx={{ borderRadius: 2, px: 3 }}
          >
            {saving ? "Saving…" : entry ? "Save changes" : "Add food"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
