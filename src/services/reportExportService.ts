import { Platform } from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import * as FileSystem from "expo-file-system/legacy";

import type {
    ReportExportData,
    ReportExportOptions,
    ReportExportResult,
} from "../types/reportExport";

import {
    getReportFileName,
    getReportMimeType,
} from "../utils/reportExportUtils";

import { generateReportHtml } from "../utils/reportPdf";

import { generateReportCsv } from "../utils/reportCsv";

// Check selected report sections.

export function hasSelectedReportSections(
  options: ReportExportOptions,
): boolean {
  return (
    options.includeFinancialSummary ||
    options.includeTransactions ||
    options.includeInventorySummary ||
    options.includeProductPerformance ||
    options.includeCategoryPerformance
  );
}

// Validate export options.

function validateExportOptions(options: ReportExportOptions): void {
  if (options.format !== "pdf" && options.format !== "csv") {
    throw new Error("Unsupported report format.");
  }

  if (!hasSelectedReportSections(options)) {
    throw new Error("Please select at least one report section.");
  }
}

// Create the temporary reports directory.

async function getReportsDirectory(): Promise<string> {
  if (!FileSystem.cacheDirectory) {
    throw new Error("Temporary file storage is unavailable.");
  }

  const directory = `${FileSystem.cacheDirectory}reports/`;

  await FileSystem.makeDirectoryAsync(directory, {
    intermediates: true,
  });

  return directory;
}

// Verify the generated file.

async function verifyReportFile(uri: string): Promise<void> {
  const information = await FileSystem.getInfoAsync(uri);

  if (!information.exists || information.isDirectory) {
    throw new Error("The report file could not be created.");
  }

  if (information.size === 0) {
    throw new Error("The generated report is empty.");
  }
}

// Remove temporary files.

async function removeTemporaryFile(uri: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(uri, {
      idempotent: true,
    });
  } catch {
    // Ignore cleanup failures.
  }
}

// Generate PDF using Base64.
// FIXED: No longer uses copyAsync.

async function createPdfReport(
  data: ReportExportData,
  options: ReportExportOptions,
  destination: string,
): Promise<void> {
  const html = generateReportHtml(data, options);

  const result = await Print.printToFileAsync({
    html,
    base64: true,
    width: 595,
    height: 842,
  });

  try {
    const base64 = result.base64;

    if (!base64) {
      throw new Error("Unable to generate PDF report content.");
    }

    await FileSystem.writeAsStringAsync(destination, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
  } finally {
    if (result.uri) {
      await removeTemporaryFile(result.uri);
    }
  }
}

// Generate CSV report.

async function createCsvReport(
  data: ReportExportData,
  options: ReportExportOptions,
  destination: string,
): Promise<void> {
  const csv = generateReportCsv(data, options);

  await FileSystem.writeAsStringAsync(destination, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}

// Generate a report in the selected format.

export async function generateReportFile(
  data: ReportExportData,
  options: ReportExportOptions,
): Promise<ReportExportResult> {
  validateExportOptions(options);

  if (Platform.OS === "web") {
    throw new Error(
      "Report exporting is currently supported on Android and iOS.",
    );
  }

  const directory = await getReportsDirectory();

  const fileName = getReportFileName(data, options.format);

  const mimeType = getReportMimeType(options.format);

  const exportId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const exportDirectory = `${directory}${exportId}/`;

  await FileSystem.makeDirectoryAsync(exportDirectory, {
    intermediates: true,
  });

  const uri = `${exportDirectory}${fileName}`;

  try {
    if (options.format === "pdf") {
      await createPdfReport(data, options, uri);
    } else {
      await createCsvReport(data, options, uri);
    }

    await verifyReportFile(uri);

    return {
      uri,
      fileName,
      format: options.format,
      mimeType,
    };
  } catch (error) {
    await removeTemporaryFile(exportDirectory);

    throw error;
  }
}

// Share an already generated report.

async function shareGeneratedReport(report: ReportExportResult): Promise<void> {
  const available = await Sharing.isAvailableAsync();

  if (!available) {
    throw new Error("File sharing is unavailable on this device.");
  }

  await Sharing.shareAsync(report.uri, {
    mimeType: report.mimeType,

    dialogTitle: `Share Sprout ${report.format.toUpperCase()} report`,

    UTI:
      report.format === "pdf"
        ? "com.adobe.pdf"
        : "public.comma-separated-values-text",
  });
}

// Generate and share a report.

export async function shareReport(
  data: ReportExportData,
  options: ReportExportOptions,
): Promise<void> {
  const report = await generateReportFile(data, options);

  await shareGeneratedReport(report);
}

// Generate and save a report.

export async function saveReport(
  data: ReportExportData,
  options: ReportExportOptions,
): Promise<boolean> {
  const report = await generateReportFile(data, options);

  if (Platform.OS === "android") {
    const permissions =
      await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

    if (!permissions.granted) {
      return false;
    }

    const baseName = report.fileName.replace(/\.(pdf|csv)$/i, "");

    const content = await FileSystem.readAsStringAsync(report.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const destination = await FileSystem.StorageAccessFramework.createFileAsync(
      permissions.directoryUri,
      baseName,
      report.mimeType,
    );

    try {
      await FileSystem.writeAsStringAsync(destination, content, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } catch (error) {
      await removeTemporaryFile(destination);

      throw error;
    }

    return true;
  }

  if (Platform.OS === "ios") {
    await shareGeneratedReport(report);

    return false;
  }

  throw new Error("Saving reports is unavailable on this platform.");
}
