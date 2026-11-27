
import { useEffect, useState, type FormEvent } from "react";
import {
  Box,
  Button,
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
import type { FoodEntry, FoodEntryDraft, FoodEntryUser } from "../types/foodEntry";

interface FoodEntryDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (draft: FoodEntryDraft) => void;
  entry?: FoodEntry | null;
  users?: FoodEntryUser[];
  defaultUser?: FoodEntryUser;
}

function toDateTimeInputValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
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

  useEffect(() => {
    if (!open) return;

    setFoodName(entry?.foodName ?? "");
    setCalories(entry ? String(entry.calories) : "");
    setDateTime(
      entry
        ? toDateTimeInputValue(entry.consumedAt)
        : toDateTimeInputValue(new Date()),
    );
    setUserId(entry?.userId ?? users?.[0]?.id ?? defaultUser?.id ?? "");
    setSubmitted(false);
  }, [defaultUser, entry, open, users]);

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

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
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

    onSave({
      foodName: foodName.trim(),
      calories: parsedCalories,
      consumedAt: parsedDateTime,
      user: selectedUser,
    });
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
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
              onClick={onClose}
              aria-label="Close dialog"
              size="small"
              sx={{ color: "text.secondary" }}
            >
              <CloseOutlined />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 2 }}>
          <Stack spacing={2.5}>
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

            <Box>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ fontWeight: 700, letterSpacing: "0.08em" }}
              >
                FOOD DETAILS
              </Typography>
              <TextField
                autoFocus
                fullWidth
                label="Food name"
                placeholder="e.g. Greek yogurt & oats"
                margin="normal"
                value={foodName}
                onChange={(event) => setFoodName(event.target.value)}
                error={Boolean(foodNameError)}
                helperText={foodNameError ? "Enter a food name." : " "}
              />
            </Box>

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
            onClick={onClose}
            color="inherit"
            variant="outlined"
            sx={{ borderColor: "divider", borderRadius: 2, px: 2.5 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            type="submit"
            sx={{ borderRadius: 2, px: 3 }}
          >
            {entry ? "Save changes" : "Add food"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
