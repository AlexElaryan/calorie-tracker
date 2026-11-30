export interface AdminReportPeriod {
    from: string;
    to: string;
    totalCalories: number;
    entryCount: number;
    activeUsers: number;
    averageCaloriesPerUser: number;
}

export interface AdminReportMetricChange {
    absolute: number;
    percentage: number | null;
}

export interface AdminReportDailyStat {
    date: string;
    totalCalories: number;
    entryCount: number;
    activeUsers: number;
}

export interface AdminReportUserStat {
    userId: string;
    userName: string;
    totalCalories: number;
    averageDailyCalories: number;
    entryCount: number;
}

export interface AdminReportsResponse {
    timezone: string;
    periods: {
        current: AdminReportPeriod;
        previous: AdminReportPeriod;
        changes: {
            totalCalories: AdminReportMetricChange;
            entryCount: AdminReportMetricChange;
            activeUsers: AdminReportMetricChange;
            averageCaloriesPerUser: AdminReportMetricChange;
        };
    };
    daily: AdminReportDailyStat[];
    users: AdminReportUserStat[];
    regularUserCount: number;
    overallAverageDailyCaloriesPerUser: number;
}
