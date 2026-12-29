import { useEffect, useState } from "react";

import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";

import type { ReportChartData, ReportChartPoint } from "../types/report";

import {
    getChartAxisValues,
    getChartBarRatio,
    getNiceChartMaximum,
    shouldShowChartLabel,
} from "../utils/reportChart";

import { formatCurrency } from "../utils/formatCurrency";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type SalesBarChartProps = {
  data: ReportChartData;

  onSelectPoint?: (point: ReportChartPoint | null) => void;
};

const ChartColors = {
  bar: "#A8D5B5",
  selectedBar: "#FFFFFF",
  axis: "#DCE8DF",
  grid: "#507261",
  selection: "#237653",
};

function formatAxisValue(value: number): string {
  if (value >= 1000000) {
    return `${Number((value / 1000000).toFixed(1))}M`;
  }

  if (value >= 1000) {
    return `${Number((value / 1000).toFixed(1))}k`;
  }

  return String(Number(value.toFixed(2)));
}

export default function SalesBarChart({
  data,
  onSelectPoint,
}: SalesBarChartProps) {
  const { fontScale } = useWindowDimensions();

  const [containerWidth, setContainerWidth] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const points = data.points;

  const firstPointId = points[0]?.id;

  const lastPointId = points[points.length - 1]?.id;

  // Reset the selected bar when
  // the reporting period changes.

  useEffect(() => {
    setSelectedId(null);
  }, [data.period, firstPointId, lastPointId]);

  const selectedPoint = points.find((point) => point.id === selectedId) ?? null;

  const maximum = getNiceChartMaximum(data.maximumSales);

  const axisValues = getChartAxisValues(data.maximumSales, 4);

  const compact = containerWidth < 280 || fontScale > 1.3;

  const chartHeight = compact ? 180 : 210;

  const axisFontSize = compact ? 9 : 10;

  const leftPadding = 40;

  const rightPadding = 12;

  const topPadding = 12;

  const bottomPadding = 32;

  const plotWidth = Math.max(1, containerWidth - leftPadding - rightPadding);

  const plotHeight = chartHeight - topPadding - bottomPadding;

  const baseline = topPadding + plotHeight;

  const slotWidth = plotWidth / Math.max(points.length, 1);

  const barWidth = Math.max(1, Math.min(32, slotWidth * 0.65));

  const maximumLabels = Math.max(
    2,
    Math.min(12, Math.floor(plotWidth / (compact ? 65 : 52))),
  );

  const hasSales = data.totalSales > 0;

  const handleSelectPoint = (point: ReportChartPoint) => {
    if (selectedId === point.id) {
      setSelectedId(null);

      onSelectPoint?.(null);

      return;
    }

    setSelectedId(point.id);

    onSelectPoint?.(point);
  };

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        setContainerWidth(event.nativeEvent.layout.width);
      }}
    >
      {containerWidth > 0 && (
        <>
          <View
            style={{
              height: chartHeight,
              width: containerWidth,
            }}
          >
            <Svg width={containerWidth} height={chartHeight}>
              {/* Horizontal grid lines */}

              {axisValues.map((value, index) => {
                const y =
                  topPadding +
                  (index / Math.max(axisValues.length - 1, 1)) * plotHeight;

                return (
                  <ReactGridLine
                    key={`grid-${index}`}
                    value={value}
                    y={y}
                    left={leftPadding}
                    right={containerWidth - rightPadding}
                    fontSize={axisFontSize}
                  />
                );
              })}

              {/* Sales bars */}

              {points.map((point, index) => {
                const ratio = getChartBarRatio(point.totalSales, maximum);

                const height = ratio * plotHeight;

                const centerX = leftPadding + index * slotWidth + slotWidth / 2;

                const selected = point.id === selectedId;

                return (
                  <Rect
                    key={point.id}
                    x={centerX - barWidth / 2}
                    y={baseline - height}
                    width={barWidth}
                    height={height}
                    rx={Math.min(3, barWidth / 2)}
                    fill={selected ? ChartColors.selectedBar : ChartColors.bar}
                  />
                );
              })}

              {/* Horizontal axis labels */}

              {points.map((point, index) => {
                if (
                  !shouldShowChartLabel(index, points.length, maximumLabels)
                ) {
                  return null;
                }

                const x = leftPadding + index * slotWidth + slotWidth / 2;

                const first = index === 0;

                const last = index === points.length - 1;

                return (
                  <SvgText
                    key={`label-${point.id}`}
                    x={
                      first
                        ? leftPadding
                        : last
                          ? containerWidth - rightPadding
                          : x
                    }
                    y={baseline + 20}
                    fill={ChartColors.axis}
                    fontSize={axisFontSize}
                    textAnchor={first ? "start" : last ? "end" : "middle"}
                  >
                    {point.label}
                  </SvgText>
                );
              })}
            </Svg>

            {/* Interactive bar touch areas */}

            <View
              style={[
                styles.touchOverlay,
                {
                  left: leftPadding,
                  top: topPadding,
                  width: plotWidth,
                  height: plotHeight,
                },
              ]}
            >
              {points.map((point) => (
                <Pressable
                  key={`touch-${point.id}`}
                  style={styles.touchArea}
                  onPress={() => handleSelectPoint(point)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    `${point.fullLabel}, ` +
                    `${formatCurrency(point.totalSales)}, ` +
                    `${point.transactionCount} ` +
                    "transactions"
                  }
                  accessibilityState={{
                    selected: point.id === selectedId,
                  }}
                />
              ))}
            </View>
          </View>

          {/* Selected sales interval */}

          {selectedPoint ? (
            <View style={styles.detailCard}>
              <View style={styles.detailHeader}>
                <Text style={styles.detailLabel}>
                  {selectedPoint.fullLabel}
                </Text>

                <Text style={styles.detailAmount}>
                  {formatCurrency(selectedPoint.totalSales)}
                </Text>
              </View>

              <View style={styles.detailDivider} />

              <View style={styles.detailMetrics}>
                <View style={styles.detailMetric}>
                  <Text style={styles.metricLabel}>Gross profit</Text>

                  <Text style={styles.metricValue}>
                    {formatCurrency(selectedPoint.grossProfit)}
                  </Text>
                </View>

                <View style={styles.detailMetric}>
                  <Text style={styles.metricLabel}>Transactions</Text>

                  <Text style={styles.metricValue}>
                    {selectedPoint.transactionCount}
                  </Text>
                </View>

                <View style={styles.detailMetric}>
                  <Text style={styles.metricLabel}>Items sold</Text>

                  <Text style={styles.metricValue}>
                    {selectedPoint.itemsSold}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  setSelectedId(null);

                  onSelectPoint?.(null);
                }}
                accessibilityRole="button"
                style={styles.clearButton}
              >
                <Text style={styles.clearText}>Clear selection</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.hint}>
              {hasSales
                ? "Tap a bar to explore sales"
                : "No sales recorded for this period"}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

// Reusable horizontal grid line.

type GridLineProps = {
  value: number;
  y: number;
  left: number;
  right: number;
  fontSize: number;
};

function ReactGridLine({ value, y, left, right, fontSize }: GridLineProps) {
  return (
    <>
      <Line
        x1={left}
        x2={right}
        y1={y}
        y2={y}
        stroke={ChartColors.grid}
        strokeWidth={1}
        strokeDasharray="4 4"
      />

      <SvgText
        x={left - 8}
        y={y + 3}
        fill={ChartColors.axis}
        fontSize={fontSize}
        textAnchor="end"
      >
        {formatAxisValue(value)}
      </SvgText>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: Spacing.sm,
  },

  touchOverlay: {
    position: "absolute",
    flexDirection: "row",
  },

  touchArea: {
    flex: 1,
    height: "100%",
  },

  hint: {
    fontSize: Typography.size.xs,
    color: ChartColors.axis,
    textAlign: "center",
    paddingVertical: Spacing.xs,
  },

  detailCard: {
    backgroundColor: ChartColors.selection,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  detailHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.xs,
  },

  detailLabel: {
    flexGrow: 1,
    flexShrink: 1,
    fontSize: Typography.size.sm,
    color: Colors.primaryLight,
  },

  detailAmount: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
  },

  detailDivider: {
    height: 1,
    backgroundColor: "#FFFFFF33",
  },

  detailMetrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },

  detailMetric: {
    flexGrow: 1,
    flexBasis: 80,
    gap: Spacing.xxs,
  },

  metricLabel: {
    fontSize: Typography.size.xs,
    color: Colors.primaryLight,
  },

  metricValue: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.white,
  },

  clearButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  clearText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.medium,
    color: Colors.white,
  },
});
