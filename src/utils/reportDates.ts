import type {
    ReportDateRange,
    ReportInterval,
    ReportPeriod,
} from "../types/report";

// Check whether a date is valid.

export function isValidDate(date: Date): boolean {
  return Number.isFinite(date.getTime());
}

// Get the beginning of a day.

export function startOfDay(date: Date): Date {
  const result = new Date(date);

  result.setHours(0, 0, 0, 0);

  return result;
}

// Get the end of a day.

export function endOfDay(date: Date): Date {
  const result = new Date(date);

  result.setHours(23, 59, 59, 999);

  return result;
}

// Get the beginning of a week.
// Monday is the first day.

export function startOfWeek(date: Date): Date {
  const result = startOfDay(date);

  const day = result.getDay();

  const difference = (day + 6) % 7;

  result.setDate(result.getDate() - difference);

  return result;
}

// Get the end of a week.
// Sunday is the last day.

export function endOfWeek(date: Date): Date {
  const result = startOfWeek(date);

  result.setDate(result.getDate() + 6);

  return endOfDay(result);
}

// Get the beginning of a month.

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

// Get the end of a month.

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

// Get the beginning of a year.

export function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
}

// Get the end of a year.

export function endOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
}

// Check if two dates represent
// the same local calendar day.

export function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

// Format a date for display.

export function formatReportDate(date: Date): string {
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Format a local date key.
// Example: 2026-12-29

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Format a transaction group label.

export function formatTransactionDate(
  date: Date,
  referenceDate: Date = new Date(),
): string {
  if (isSameDay(date, referenceDate)) {
    return "Today";
  }

  const yesterday = startOfDay(referenceDate);

  yesterday.setDate(yesterday.getDate() - 1);

  if (isSameDay(date, yesterday)) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Format the selected report period.

export function formatReportRange(
  period: ReportPeriod,
  startDate: Date,
  endDate: Date,
  referenceDate: Date = new Date(),
): string {
  switch (period) {
    case "daily": {
      if (isSameDay(startDate, referenceDate)) {
        return "Today";
      }

      const yesterday = startOfDay(referenceDate);

      yesterday.setDate(yesterday.getDate() - 1);

      if (isSameDay(startDate, yesterday)) {
        return "Yesterday";
      }

      return formatReportDate(startDate);
    }

    case "weekly": {
      const sameYear = startDate.getFullYear() === endDate.getFullYear();

      const sameMonth = sameYear && startDate.getMonth() === endDate.getMonth();

      if (sameMonth) {
        const month = startDate.toLocaleDateString("en-PH", { month: "short" });

        return (
          `${month} ` +
          `${startDate.getDate()}–` +
          `${endDate.getDate()}, ` +
          `${endDate.getFullYear()}`
        );
      }

      if (sameYear) {
        const startLabel = startDate.toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
        });

        return `${startLabel} – ` + formatReportDate(endDate);
      }

      return `${formatReportDate(startDate)} – ` + formatReportDate(endDate);
    }

    case "monthly":
      return startDate.toLocaleDateString("en-PH", {
        month: "long",
        year: "numeric",
      });

    case "yearly":
      return String(startDate.getFullYear());
  }
}

// Generate the selected report date range.

export function getReportDateRange(
  period: ReportPeriod,
  selectedDate: Date = new Date(),
  referenceDate: Date = new Date(),
): ReportDateRange {
  if (!isValidDate(selectedDate)) {
    throw new Error("Invalid report date.");
  }

  let startDate: Date;
  let endDate: Date;

  switch (period) {
    case "daily":
      startDate = startOfDay(selectedDate);
      endDate = endOfDay(selectedDate);
      break;

    case "weekly":
      startDate = startOfWeek(selectedDate);
      endDate = endOfWeek(selectedDate);
      break;

    case "monthly":
      startDate = startOfMonth(selectedDate);
      endDate = endOfMonth(selectedDate);
      break;

    case "yearly":
      startDate = startOfYear(selectedDate);
      endDate = endOfYear(selectedDate);
      break;

    default:
      throw new Error("Invalid report period.");
  }

  return {
    period,
    startDate,
    endDate,
    label: formatReportRange(period, startDate, endDate, referenceDate),
  };
}

// Navigate between reporting periods.
//
// direction = -1: Previous period
// direction =  1: Next period

export function shiftReportDate(
  period: ReportPeriod,
  selectedDate: Date,
  direction: -1 | 1,
): Date {
  const range = getReportDateRange(period, selectedDate);

  const result = new Date(range.startDate);

  switch (period) {
    case "daily":
      result.setDate(result.getDate() + direction);
      break;

    case "weekly":
      result.setDate(result.getDate() + direction * 7);
      break;

    case "monthly":
      result.setMonth(result.getMonth() + direction);
      break;

    case "yearly":
      result.setFullYear(result.getFullYear() + direction);
      break;
  }

  return result;
}

// Prevent navigation into future periods.

export function canNavigateNext(
  period: ReportPeriod,
  selectedDate: Date,
  referenceDate: Date = new Date(),
): boolean {
  const selectedRange = getReportDateRange(period, selectedDate);

  const currentRange = getReportDateRange(period, referenceDate);

  return selectedRange.startDate.getTime() < currentRange.startDate.getTime();
}

// Navigate safely to the next period.

export function getNextReportDate(
  period: ReportPeriod,
  selectedDate: Date,
  referenceDate: Date = new Date(),
): Date {
  if (!canNavigateNext(period, selectedDate, referenceDate)) {
    return new Date(selectedDate);
  }

  return shiftReportDate(period, selectedDate, 1);
}

// Navigate to the previous period.

export function getPreviousReportDate(
  period: ReportPeriod,
  selectedDate: Date,
): Date {
  return shiftReportDate(period, selectedDate, -1);
}

// Check whether a transaction date
// belongs to the selected report range.

export function isDateWithinRange(
  value: Date | string,
  range: ReportDateRange,
): boolean {
  const date = value instanceof Date ? value : new Date(value);

  if (!isValidDate(date)) {
    return false;
  }

  const timestamp = date.getTime();

  return (
    timestamp >= range.startDate.getTime() &&
    timestamp <= range.endDate.getTime()
  );
}

// Get the chart grouping interval.

export function getReportInterval(period: ReportPeriod): ReportInterval {
  switch (period) {
    case "daily":
      return "hour";

    case "weekly":
    case "monthly":
      return "day";

    case "yearly":
      return "month";
  }
}

// Get the number of days in a month.

export function getDaysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

// Check if the selected report period
// is the current reporting period.

export function isCurrentReportPeriod(
  period: ReportPeriod,
  selectedDate: Date,
  referenceDate: Date = new Date(),
): boolean {
  const selectedRange = getReportDateRange(period, selectedDate);

  const currentRange = getReportDateRange(period, referenceDate);

  return selectedRange.startDate.getTime() === currentRange.startDate.getTime();
}
