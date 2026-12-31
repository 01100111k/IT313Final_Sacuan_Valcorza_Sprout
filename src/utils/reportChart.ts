import type { Sale } from "@/types/sale";

import type {
    ReportChartData,
    ReportChartPoint,
    ReportDateRange,
} from "@/types/report";

import {
    endOfDay,
    endOfMonth,
    getDaysInMonth,
    getLocalDateKey,
    getReportInterval,
    isDateWithinRange,
    startOfDay,
    startOfMonth,
} from "@/utils/reportDates";

import { calculateReportSummary } from "@/utils/reportCalculations";

// Format an hourly chart label.
// Example: 8 AM, 12 PM, 4 PM.

function formatHourLabel(hour: number): string {
  const period = hour < 12 ? "AM" : "PM";

  const displayHour = hour % 12 || 12;

  return `${displayHour} ${period}`;
}

// Format a complete date label.

function formatFullDate(date: Date): string {
  return date.toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// Create an empty chart data point.

function createEmptyChartPoint(
  id: string,
  label: string,
  fullLabel: string,
  startDate: Date,
  endDate: Date,
): ReportChartPoint {
  return {
    id,

    label,

    fullLabel,

    startDate,

    endDate,

    totalSales: 0,

    totalCost: 0,

    grossProfit: 0,

    transactionCount: 0,

    itemsSold: 0,
  };
}

// Generate 24 hourly chart points.

function createHourlyPoints(range: ReportDateRange): ReportChartPoint[] {
  const points: ReportChartPoint[] = [];

  const date = range.startDate;

  const dateKey = getLocalDateKey(date);

  for (let hour = 0; hour < 24; hour++) {
    const startDate = new Date(date);

    startDate.setHours(hour, 0, 0, 0);

    const endDate = new Date(date);

    endDate.setHours(hour, 59, 59, 999);

    const label = formatHourLabel(hour);

    const fullLabel = `${formatFullDate(date)} · ${label}`;

    points.push(
      createEmptyChartPoint(
        `${dateKey}-${String(hour).padStart(2, "0")}`,
        label,
        fullLabel,
        startDate,
        endDate,
      ),
    );
  }

  return points;
}

// Generate seven daily chart points
// for a Monday-to-Sunday week.

function createWeeklyPoints(range: ReportDateRange): ReportChartPoint[] {
  const points: ReportChartPoint[] = [];

  for (let day = 0; day < 7; day++) {
    const date = new Date(range.startDate);

    date.setDate(date.getDate() + day);

    const label = date.toLocaleDateString("en-PH", {
      weekday: "short",
    });

    points.push(
      createEmptyChartPoint(
        getLocalDateKey(date),

        label,

        formatFullDate(date),

        startOfDay(date),

        endOfDay(date),
      ),
    );
  }

  return points;
}

// Generate daily chart points
// for the selected month.

function createMonthlyPoints(range: ReportDateRange): ReportChartPoint[] {
  const points: ReportChartPoint[] = [];

  const date = range.startDate;

  const year = date.getFullYear();

  const month = date.getMonth();

  const daysInMonth = getDaysInMonth(date);

  for (let day = 1; day <= daysInMonth; day++) {
    const currentDate = new Date(year, month, day);

    points.push(
      createEmptyChartPoint(
        getLocalDateKey(currentDate),

        String(day),

        formatFullDate(currentDate),

        startOfDay(currentDate),

        endOfDay(currentDate),
      ),
    );
  }

  return points;
}

// Generate 12 monthly chart points
// for the selected year.

function createYearlyPoints(range: ReportDateRange): ReportChartPoint[] {
  const points: ReportChartPoint[] = [];

  const year = range.startDate.getFullYear();

  for (let month = 0; month < 12; month++) {
    const date = new Date(year, month, 1);

    const monthKey = String(month + 1).padStart(2, "0");

    const label = date.toLocaleDateString("en-PH", {
      month: "short",
    });

    const fullLabel = date.toLocaleDateString("en-PH", {
      month: "long",
      year: "numeric",
    });

    points.push(
      createEmptyChartPoint(
        `${year}-${monthKey}`,

        label,

        fullLabel,

        startOfMonth(date),

        endOfMonth(date),
      ),
    );
  }

  return points;
}

// Generate empty chart points
// based on the selected report period.

export function createReportChartPoints(
  range: ReportDateRange,
): ReportChartPoint[] {
  switch (range.period) {
    case "daily":
      return createHourlyPoints(range);

    case "weekly":
      return createWeeklyPoints(range);

    case "monthly":
      return createMonthlyPoints(range);

    case "yearly":
      return createYearlyPoints(range);
  }
}

// Generate the chart grouping key
// for an individual transaction.

function getSaleChartKey(sale: Sale, range: ReportDateRange): string | null {
  const date = new Date(sale.createdAt);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  switch (range.period) {
    case "daily": {
      const hour = String(date.getHours()).padStart(2, "0");

      return `${getLocalDateKey(date)}-${hour}`;
    }

    case "weekly":
    case "monthly":
      return getLocalDateKey(date);

    case "yearly": {
      const year = date.getFullYear();

      const month = String(date.getMonth() + 1).padStart(2, "0");

      return `${year}-${month}`;
    }
  }
}

// Generate complete sales chart data.

export function generateReportChartData(
  sales: Sale[],
  range: ReportDateRange,
): ReportChartData {
  const emptyPoints = createReportChartPoints(range);

  const salesGroups = new Map<string, Sale[]>();

  // Group transactions by interval.

  for (const sale of sales) {
    if (!isDateWithinRange(sale.createdAt, range)) {
      continue;
    }

    const key = getSaleChartKey(sale, range);

    if (!key) {
      continue;
    }

    const existing = salesGroups.get(key);

    if (existing) {
      existing.push(sale);
    } else {
      salesGroups.set(key, [sale]);
    }
  }

  // Populate each chart point
  // using its grouped transactions.

  const points = emptyPoints.map((point): ReportChartPoint => {
    const transactions = salesGroups.get(point.id) ?? [];

    const summary = calculateReportSummary(transactions);

    return {
      ...point,

      totalSales: summary.totalSales,

      totalCost: summary.totalCost,

      grossProfit: summary.grossProfit,

      transactionCount: summary.transactionCount,

      itemsSold: summary.itemsSold,
    };
  });

  // Calculate the highest sales value.

  const maximumSales = Math.max(0, ...points.map((point) => point.totalSales));

  // Calculate total chart revenue
  // using integer cents.

  const totalSalesInCents = points.reduce(
    (total, point) => total + Math.round(point.totalSales * 100),
    0,
  );

  return {
    period: range.period,

    interval: getReportInterval(range.period),

    points,

    maximumSales,

    totalSales: totalSalesInCents / 100,
  };
}

// Get the highest-performing
// sales interval.

export function getHighestSalesPoint(
  points: ReportChartPoint[],
): ReportChartPoint | null {
  let highest: ReportChartPoint | null = null;

  for (const point of points) {
    if (point.totalSales <= 0) {
      continue;
    }

    if (!highest || point.totalSales > highest.totalSales) {
      highest = point;
    }
  }

  return highest;
}

// Calculate a readable chart maximum.
// Examples:
// 85   -> 100
// 350  -> 500
// 1200 -> 2000

export function getNiceChartMaximum(maximumSales: number): number {
  if (!Number.isFinite(maximumSales) || maximumSales <= 0) {
    return 100;
  }

  const magnitude = Math.pow(10, Math.floor(Math.log10(maximumSales)));

  const normalized = maximumSales / magnitude;

  let roundedMaximum: number;

  if (normalized <= 1) {
    roundedMaximum = 1;
  } else if (normalized <= 2) {
    roundedMaximum = 2;
  } else if (normalized <= 5) {
    roundedMaximum = 5;
  } else {
    roundedMaximum = 10;
  }

  return roundedMaximum * magnitude;
}

// Generate vertical chart axis values.

export function getChartAxisValues(
  maximumSales: number,
  divisions: number = 4,
): number[] {
  const maximum = getNiceChartMaximum(maximumSales);

  const safeDivisions = Number.isFinite(divisions)
    ? Math.min(20, Math.max(1, Math.floor(divisions)))
    : 4;

  const step = maximum / safeDivisions;

  return Array.from(
    {
      length: safeDivisions + 1,
    },
    (_, index) => Number((maximum - step * index).toFixed(2)),
  );
}

// Calculate a normalized bar height.
// Returns a value between 0 and 1.

export function getChartBarRatio(value: number, maximum: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(maximum) || maximum <= 0) {
    return 0;
  }

  return Math.min(1, Math.max(0, value / maximum));
}

// Determine whether a chart label
// should be displayed.
//
// Prevents overcrowding on small screens.

export function shouldShowChartLabel(
  index: number,
  totalPoints: number,
  maximumLabels: number = 6,
): boolean {
  if (totalPoints <= 0 || index < 0 || index >= totalPoints) {
    return false;
  }

  const safeMaximumLabels = Number.isFinite(maximumLabels)
    ? Math.max(2, Math.floor(maximumLabels))
    : 6;

  if (totalPoints <= safeMaximumLabels) {
    return true;
  }

  if (index === 0 || index === totalPoints - 1) {
    return true;
  }

  for (let labelIndex = 1; labelIndex < safeMaximumLabels - 1; labelIndex++) {
    const position = Math.round(
      (labelIndex * (totalPoints - 1)) / (safeMaximumLabels - 1),
    );

    if (index === position) {
      return true;
    }
  }

  return false;
}
