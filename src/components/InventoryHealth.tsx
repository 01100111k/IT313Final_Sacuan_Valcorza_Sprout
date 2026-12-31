import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import {
    Boxes,
    Info,
    Package,
    PackageX,
    TriangleAlert,
} from "lucide-react-native";

import ReportMetricCard from "@/components/ReportMetricCard";

import type { ReportInventorySummary } from "@/types/report";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type InventoryHealthProps = {
  inventory: ReportInventorySummary;
};

export default function InventoryHealth({ inventory }: InventoryHealthProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Determine current stock conditions.

  const hasLowStock = inventory.lowStockCount > 0;

  const hasOutOfStock = inventory.outOfStockCount > 0;

  return (
    <View style={styles.container}>
      {/* Section header */}

      <View style={styles.header}>
        <Text style={styles.title}>Inventory health</Text>

        <Text style={styles.subtitle}>Monitor your current stock levels.</Text>
      </View>

      {/* Inventory metric cards */}

      <View style={styles.grid}>
        {/* Total registered products */}

        <ReportMetricCard
          label="Total products"
          value={inventory.totalProducts.toLocaleString()}
          compact={compact}
          helperText="Registered products"
          icon={<Package size={20} color={Colors.primary} />}
        />

        {/* Total available stock */}

        <ReportMetricCard
          label="Total stock"
          value={inventory.totalStock.toLocaleString()}
          compact={compact}
          helperText="Available units"
          icon={<Boxes size={20} color={Colors.primary} />}
        />

        {/* Low-stock products */}

        <ReportMetricCard
          label="Low-stock products"
          value={inventory.lowStockCount.toLocaleString()}
          variant={hasLowStock ? "warning" : "default"}
          compact={compact}
          helperText={
            hasLowStock ? "Needs restocking soon" : "No low-stock products"
          }
          icon={
            <TriangleAlert
              size={20}
              color={hasLowStock ? Colors.warning : Colors.primary}
            />
          }
        />

        {/* Out-of-stock products */}

        <ReportMetricCard
          label="Out of stock"
          value={inventory.outOfStockCount.toLocaleString()}
          variant={hasOutOfStock ? "error" : "default"}
          compact={compact}
          helperText={
            hasOutOfStock ? "No remaining units" : "No out-of-stock products"
          }
          icon={
            <PackageX
              size={20}
              color={hasOutOfStock ? Colors.error : Colors.primary}
            />
          }
        />
      </View>

      {/* Inventory information */}

      <View style={styles.infoContainer}>
        <Info size={16} color={Colors.primary} />

        <Text style={styles.infoText}>
          Inventory statistics reflect current stock levels regardless of the
          selected reporting period.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",

    gap: Spacing.sm,
  },

  header: {
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  grid: {
    flexDirection: "row",

    flexWrap: "wrap",

    gap: Spacing.sm,
  },

  infoContainer: {
    flexDirection: "row",

    alignItems: "flex-start",

    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.md,

    padding: Spacing.sm,

    gap: Spacing.xs,
  },

  infoText: {
    flex: 1,

    fontSize: Typography.size.xs,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },
});
