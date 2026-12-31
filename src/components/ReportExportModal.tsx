import { useEffect, useRef, useState } from "react";

import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    CalendarDays,
    Circle,
    CircleCheck,
    Download,
    FileSpreadsheet,
    FileText,
    Info,
    Share2,
    ShieldAlert,
    Square,
    SquareCheck,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";

import type {
    ReportExportAction,
    ReportExportData,
    ReportExportFormat,
    ReportExportOptions,
} from "@/types/reportExport";

import { DEFAULT_REPORT_EXPORT_OPTIONS } from "@/types/reportExport";

import {
    getReportFileName,
    getReportPeriodLabel,
} from "@/utils/reportExportUtils";

import {
    hasSelectedReportSections,
    saveReport,
    shareReport,
} from "@/services/reportExportService";

import { Colors } from "@/constants/colors";

import { Radius, Spacing } from "@/constants/spacing";

import { Typography } from "@/constants/typography";

// Component properties.

type ReportExportModalProps = {
  visible: boolean;
  data: ReportExportData | null;
  onClose: () => void;
};

// Available report sections.

type ReportSectionKey =
  | "includeFinancialSummary"
  | "includeTransactions"
  | "includeInventorySummary"
  | "includeProductPerformance"
  | "includeCategoryPerformance";

const REPORT_SECTIONS: {
  key: ReportSectionKey;
  title: string;
  description: string;
}[] = [
  {
    key: "includeFinancialSummary",
    title: "Financial summary",
    description: "Sales, costs, gross profit and profit margin.",
  },
  {
    key: "includeTransactions",
    title: "Transaction history",
    description: "Completed sales and payment information.",
  },
  {
    key: "includeInventorySummary",
    title: "Inventory summary",
    description: "Current stock levels and inventory value.",
  },
  {
    key: "includeProductPerformance",
    title: "Product performance",
    description: "Sales and profit for individual products.",
  },
  {
    key: "includeCategoryPerformance",
    title: "Category performance",
    description: "Sales performance by product category.",
  },
];

// File format selection card.

type FormatCardProps = {
  format: ReportExportFormat;
  selected: boolean;
  disabled: boolean;
  compact: boolean;
  onPress: () => void;
};

function FormatCard({
  format,
  selected,
  disabled,
  compact,
  onPress,
}: FormatCardProps) {
  const FormatIcon = format === "pdf" ? FileText : FileSpreadsheet;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={
        format === "pdf" ? "PDF printable document" : "CSV spreadsheet data"
      }
      accessibilityState={{
        checked: selected,
        disabled,
      }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.formatCard,

        compact && styles.compactFormatCard,

        selected && styles.selectedFormatCard,

        pressed && styles.pressed,

        disabled && styles.disabled,
      ]}
    >
      <View style={styles.formatIconRow}>
        <View style={styles.formatIcon}>
          <FormatIcon size={26} color={Colors.primary} />
        </View>

        {selected ? (
          <CircleCheck size={20} color={Colors.primary} />
        ) : (
          <Circle size={20} color={Colors.textMuted} />
        )}
      </View>

      <Text style={styles.formatTitle}>{format.toUpperCase()}</Text>

      <Text style={styles.formatDescription}>
        {format === "pdf" ? "Printable document" : "Spreadsheet data"}
      </Text>
    </Pressable>
  );
}

// Main export modal.

export default function ReportExportModal({
  visible,
  data,
  onClose,
}: ReportExportModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  const [options, setOptions] = useState<ReportExportOptions>({
    ...DEFAULT_REPORT_EXPORT_OPTIONS,
  });

  const [action, setAction] = useState<ReportExportAction | null>(null);

  const busyRef = useRef(false);

  const busy = action !== null;

  // Reset options when opening the modal.

  useEffect(() => {
    if (visible && !busyRef.current) {
      setOptions({
        ...DEFAULT_REPORT_EXPORT_OPTIONS,
      });
    }
  }, [visible]);

  const selectedCount = REPORT_SECTIONS.filter(
    (section) => options[section.key],
  ).length;

  const allSelected = selectedCount === REPORT_SECTIONS.length;

  const canExport =
    data !== null && hasSelectedReportSections(options) && !busy;

  // Change the selected file format.

  function handleFormatChange(format: ReportExportFormat) {
    if (busyRef.current) return;

    setOptions((current) => ({
      ...current,
      format,
    }));
  }

  // Toggle an individual report section.

  function handleToggleSection(key: ReportSectionKey) {
    if (busyRef.current) return;

    setOptions((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  // Select or deselect every section.

  function handleToggleAll() {
    if (busyRef.current) return;

    setOptions((current) => {
      const nextValue = !REPORT_SECTIONS.every(
        (section) => current[section.key],
      );

      return {
        ...current,
        includeFinancialSummary: nextValue,
        includeTransactions: nextValue,
        includeInventorySummary: nextValue,
        includeProductPerformance: nextValue,
        includeCategoryPerformance: nextValue,
      };
    });
  }

  // Prevent closing while exporting.

  function handleClose() {
    if (busyRef.current) return;

    onClose();
  }

  // Save or share the selected report.

  async function handleExport(exportAction: ReportExportAction) {
    if (!data || busyRef.current || !hasSelectedReportSections(options)) {
      return;
    }

    busyRef.current = true;

    setAction(exportAction);

    const exportOptions = {
      ...options,
    };

    try {
      if (exportAction === "save") {
        const saved = await saveReport(data, exportOptions);

        if (saved) {
          Alert.alert(
            "Report saved",
            `Your ${exportOptions.format.toUpperCase()} report has been saved successfully.`,
          );
        }
      } else {
        await shareReport(data, exportOptions);
      }
    } catch (error) {
      Alert.alert(
        exportAction === "save"
          ? "Unable to save report"
          : "Unable to share report",

        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      busyRef.current = false;

      setAction(null);
    }
  }

  if (!data) return null;

  const periodLabel = getReportPeriodLabel(data.period);

  const fileName = getReportFileName(data, options.format);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={styles.container}
        edges={["top", "bottom", "left", "right"]}
      >
        {/* Fixed header */}

        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>Export report</Text>

            <Text style={styles.subtitle}>
              Save or share your business report.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close export report"
            accessibilityState={{
              disabled: busy,
            }}
            disabled={busy}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <X size={24} color={Colors.darkGreen} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            compact && styles.compactContent,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Selected reporting period */}

          <View style={styles.periodCard}>
            <View style={styles.periodIcon}>
              <CalendarDays size={24} color={Colors.primary} />
            </View>

            <View style={styles.periodContent}>
              <Text style={styles.periodCaption}>
                Selected reporting period
              </Text>

              <Text style={styles.periodTitle}>{periodLabel} report</Text>

              <Text style={styles.periodDate}>{data.dateRange.label}</Text>
            </View>
          </View>

          {/* File format selection */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>File format</Text>

            <Text style={styles.sectionDescription}>
              Choose how you want to export your report.
            </Text>

            <View
              style={[styles.formatRow, compact && styles.compactFormatRow]}
            >
              <FormatCard
                format="pdf"
                selected={options.format === "pdf"}
                disabled={busy}
                compact={compact}
                onPress={() => handleFormatChange("pdf")}
              />

              <FormatCard
                format="csv"
                selected={options.format === "csv"}
                disabled={busy}
                compact={compact}
                onPress={() => handleFormatChange("csv")}
              />
            </View>
          </View>

          {/* Report section selection */}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Include in report</Text>

              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={handleToggleAll}
                style={styles.selectAllButton}
              >
                <Text style={[styles.selectAllText, busy && styles.disabled]}>
                  {allSelected ? "Deselect all" : "Select all"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.sectionsCard}>
              {REPORT_SECTIONS.map((section, index) => {
                const checked = options[section.key];

                return (
                  <View key={section.key}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={section.title}
                      accessibilityHint={section.description}
                      accessibilityState={{
                        checked,
                        disabled: busy,
                      }}
                      disabled={busy}
                      onPress={() => handleToggleSection(section.key)}
                      style={({ pressed }) => [
                        styles.sectionRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      {checked ? (
                        <SquareCheck size={24} color={Colors.primary} />
                      ) : (
                        <Square size={24} color={Colors.textMuted} />
                      )}

                      <View style={styles.sectionRowContent}>
                        <Text style={styles.sectionRowTitle}>
                          {section.title}
                        </Text>

                        <Text style={styles.sectionRowDescription}>
                          {section.description}
                        </Text>
                      </View>
                    </Pressable>

                    {index < REPORT_SECTIONS.length - 1 && (
                      <View style={styles.divider} />
                    )}
                  </View>
                );
              })}
            </View>

            <Text style={styles.selectedCount}>
              {selectedCount} of {REPORT_SECTIONS.length} sections selected
            </Text>

            {selectedCount === 0 && (
              <Text style={styles.errorText}>
                Please select at least one report section.
              </Text>
            )}
          </View>

          {/* Filename preview */}

          <View style={styles.filePreview}>
            <View style={styles.filePreviewIcon}>
              {options.format === "pdf" ? (
                <FileText size={24} color={Colors.primary} />
              ) : (
                <FileSpreadsheet size={24} color={Colors.primary} />
              )}
            </View>

            <View style={styles.filePreviewContent}>
              <Text style={styles.filePreviewLabel}>File name</Text>

              <Text selectable style={styles.fileName}>
                {fileName}
              </Text>
            </View>
          </View>

          {/* Inventory information */}

          {options.includeInventorySummary && (
            <View style={styles.infoCard}>
              <Info size={20} color={Colors.primary} />

              <Text style={styles.infoText}>
                Inventory information reflects current stock, regardless of the
                selected reporting period.
              </Text>
            </View>
          )}

          {/* Privacy notice */}

          <View style={styles.warningCard}>
            <ShieldAlert size={22} color={Colors.warning} />

            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>
                Private business information
              </Text>

              <Text style={styles.warningText}>
                Reports may contain product costs, profits and other
                confidential information. Only share them with trusted
                recipients.
              </Text>
            </View>
          </View>

          {/* Export actions */}

          <View style={styles.actions}>
            <Button
              title={`Save ${options.format.toUpperCase()} report`}
              onPress={() => handleExport("save")}
              disabled={!canExport}
              loading={action === "save"}
              icon={<Download size={20} color={Colors.white} />}
            />

            <Button
              title="Share report"
              variant="outline"
              onPress={() => handleExport("share")}
              disabled={!canExport}
              loading={action === "share"}
              icon={<Share2 size={20} color={Colors.primary} />}
            />

            <Button
              title="Cancel"
              variant="text"
              onPress={handleClose}
              disabled={busy}
            />
          </View>

          <Text style={styles.footer}>
            Grow your small business, one sale at a time.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Component styling.

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  header: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollView: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: Spacing.screenPadding,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },

  compactContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },

  periodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  periodIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  periodContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  periodCaption: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  periodTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  periodDate: {
    fontSize: Typography.size.sm,
    color: Colors.primary,
  },

  section: {
    gap: Spacing.sm,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    flexShrink: 1,
  },

  sectionDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  formatRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },

  compactFormatRow: {
    flexDirection: "column",
  },

  formatCard: {
    flex: 1,
    minWidth: 0,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    padding: Spacing.md,
    gap: Spacing.xs,
  },

  compactFormatCard: {
    flex: 0,
    width: "100%",
  },

  selectedFormatCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },

  formatIconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.xs,
  },

  formatIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  formatTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  formatDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  selectAllButton: {
    minHeight: 44,
    justifyContent: "center",
  },

  selectAllText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  sectionsCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
  },

  sectionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 64,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },

  sectionRowContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  sectionRowTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  sectionRowDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  selectedCount: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  errorText: {
    fontSize: Typography.size.sm,
    color: Colors.error,
  },

  filePreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  filePreviewIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  filePreviewContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  filePreviewLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  fileName: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
    lineHeight: Typography.lineHeight.tight,
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  infoText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.darkGreen,
    lineHeight: Typography.lineHeight.tight,
  },

  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  warningContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  warningTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.warning,
  },

  warningText: {
    fontSize: Typography.size.sm,
    color: Colors.warning,
    lineHeight: Typography.lineHeight.tight,
  },

  actions: {
    gap: Spacing.sm,
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  footer: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.sm,
  },
});
