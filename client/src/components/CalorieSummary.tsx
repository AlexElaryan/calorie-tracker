import { Box, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import LocalFireDepartmentOutlined from "@mui/icons-material/LocalFireDepartmentOutlined";

interface CalorieSummaryProps {
  consumed: number;
  dailyGoal: number;
  dateFiltered: boolean;
}

export default function CalorieSummary({
  consumed,
  dailyGoal,
  dateFiltered,
}: CalorieSummaryProps) {
  const remaining = Math.max(dailyGoal - consumed, 0);
  const progress = Math.min((consumed / dailyGoal) * 100, 100);

  return (
    <Paper
      variant="outlined"
      sx={{
        height: "100%",
        p: { xs: 2.5, sm: 3 },
        borderColor: "divider",
        borderRadius: 3.5,
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: "flex-start" }}
      >
        <Box>
          <Typography
            variant="overline"
            color="text.secondary"
            sx={{ fontWeight: 700, letterSpacing: "0.08em" }}
          >
            {dateFiltered ? "CALORIES IN SELECTED DATES" : "CALORIES CONSUMED"}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 0.5, alignItems: "baseline" }}
          >
            <Typography variant="h4" sx={{ fontSize: { xs: 34, sm: 40 } }}>
              {consumed.toLocaleString()}
            </Typography>
            {!dateFiltered && (
              <Typography variant="body2" color="text.secondary">
                of {dailyGoal.toLocaleString()} kcal
              </Typography>
            )}
          </Stack>
        </Box>
        <Box
          sx={{
            width: 44,
            height: 44,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            borderRadius: 2.5,
            bgcolor: "primary.light",
            color: "primary.main",
          }}
        >
          <LocalFireDepartmentOutlined />
        </Box>
      </Stack>

      {dateFiltered ? (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 3.25 }}
        >
          Total across the selected date range
        </Typography>
      ) : (
        <>
          <LinearProgress
            aria-label={`${Math.round(progress)}% of daily calorie goal`}
            variant="determinate"
            value={progress}
            sx={{
              mt: 3.25,
              height: 9,
              borderRadius: 5,
              bgcolor: "#EAF0EC",
              "& .MuiLinearProgress-bar": {
                borderRadius: 5,
              },
            }}
          />

          <Stack
            direction="row"
            sx={{
              mt: 1.5,
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {Math.round(progress)}% of daily goal
            </Typography>
            <Typography
              variant="body2"
              color="primary.dark"
              sx={{ fontWeight: 700 }}
            >
              {remaining.toLocaleString()} kcal remaining
            </Typography>
          </Stack>
        </>
      )}
    </Paper>
  );
}
