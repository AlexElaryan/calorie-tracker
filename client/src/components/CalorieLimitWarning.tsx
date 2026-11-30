import { Alert } from "@mui/material";
import type { ExceededCalorieDay } from "../utils/foodEntries";

interface CalorieLimitWarningProps {
  days: ExceededCalorieDay[];
  calorieLimit: number;
}

function formatLocalDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export default function CalorieLimitWarning({
  days,
  calorieLimit,
}: CalorieLimitWarningProps) {
  if (days.length === 0) return null;

  return (
    <Alert severity="warning" variant="outlined">
      The {calorieLimit.toLocaleString()} calorie daily limit has been reached
      or exceeded on{" "}
      {days
        .map(
          ({ date, calories }) =>
            `${formatLocalDate(date)} (${calories.toLocaleString()} kcal)`,
        )
        .join(", ")}
      .
    </Alert>
  );
}
