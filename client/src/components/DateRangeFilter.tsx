import { Button, Paper, Stack, TextField, Typography } from "@mui/material";
import FilterAltOffOutlined from "@mui/icons-material/FilterAltOffOutlined";

interface DateRangeFilterProps {
    startDate: string;
    endDate: string;
    onStartDateChange: (date: string) => void;
    onEndDateChange: (date: string) => void;
}

export default function DateRangeFilter({ startDate, endDate, onStartDateChange, onEndDateChange }: DateRangeFilterProps) {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: { xs: 2, sm: 2.5 },
                borderColor: "divider",
                borderRadius: 3,
            }}
        >
        <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ alignItems: { xs: "stretch", sm: "center" } }}
        >
            <Typography
                variant="subtitle2"
                sx={{ minWidth: { sm: 92 }, fontWeight: 700 }}
            >
                Filter dates
            </Typography>
            <TextField
                label="From"
                type="date"
                size="small"
                fullWidth
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                slotProps={{
                    inputLabel: {
                        shrink: true,
                    },
                    htmlInput: { max: endDate || undefined },
                }}
            />
            <TextField
                label="To"
                type="date"
                size="small"
                fullWidth
                value={endDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                slotProps={{
                    inputLabel: {
                        shrink: true,
                    },
                    htmlInput: { min: startDate || undefined },
                }}
            />
            <Button
                variant="text"
                type="button"
                color="inherit"
                startIcon={<FilterAltOffOutlined />}
                disabled={!startDate && !endDate}
                sx={{
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                    color: "text.secondary",
                }}
                onClick={() => {
                    onStartDateChange("");
                    onEndDateChange("");
                }}
                >
                    Clear filters
            </Button>
        </Stack>
        </Paper>
    );
}