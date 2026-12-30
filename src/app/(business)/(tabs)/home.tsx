import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { useRouter } from "expo-router";

import {
  ArrowRight,
  ChevronRight,
  Package,
  Receipt,
  ShoppingCart,
  Sprout,
  TrendingUp,
} from "lucide-react-native";

import NotificationBell from "../../../components/NotificationBell";
import useNotifications from "../../../hooks/useNotifications";

import Button from "../../../components/Button";
import Card from "../../../components/Card";
import ProductAvatar from "../../../components/ProductAvatar";
import ProfileAvatar from "../../../components/ProfileAvatar";

import { useDemoProfile } from "../../../hooks/useDemoProfile";

import { useBusiness } from "../../../context/BusinessContext";

import { Colors } from "../../../constants/colors";
import { Radius, Spacing } from "../../../constants/spacing";
import { Typography } from "../../../constants/typography";

import { formatCurrency } from "../../../utils/formatCurrency";

import { fromCentavos, toCentavos } from "../../../utils/payment";

function isToday(dateString: string) {
  const date = new Date(dateString);
  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

export default function HomeScreen() {
  const router = useRouter();

  const { profile } = useDemoProfile();
  const [failedAvatarUri, setFailedAvatarUri] = useState<string | null>(null);
  const avatarUri = profile?.avatarUri;

  const { products, sales, loading, storageError } = useBusiness();

  const { unreadCount, loading: notificationsLoading } = useNotifications();

  const sellerName = profile?.name || "Seller";

  const firstName = sellerName.trim().split(/\s+/)[0];

  // Today's completed transactions.

  const todaySales = sales.filter((sale) => isToday(sale.createdAt));

  const totalSales = fromCentavos(
    todaySales.reduce((total, sale) => total + toCentavos(sale.totalAmount), 0),
  );

  const grossProfit = fromCentavos(
    todaySales.reduce((total, sale) => total + toCentavos(sale.grossProfit), 0),
  );

  const transactionCount = todaySales.length;

  // Products at or below their stock threshold.

  const lowStockProducts = useMemo(() => {
    return products
      .filter((product) => product.stock <= product.threshold)
      .sort((a, b) => a.stock - b.stock);
  }, [products]);

  const latestSales = sales.slice(0, 3);

  const currentDate = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const formatSaleTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleNotifications = () => {
    router.push("/notifications");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />

          <Text style={styles.subtitle}>Loading your dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (storageError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <Text style={styles.sectionTitle}>Unable to load dashboard</Text>

          <Text style={styles.emptyDescription}>{storageError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Dashboard Header */}

        <View style={styles.header}>
          <Pressable
            onPress={() => router.push("/settings")}
            accessibilityRole="button"
            accessibilityLabel="Open profile settings"
          >
            {avatarUri && avatarUri !== failedAvatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.profileImage}
                onError={() => setFailedAvatarUri(avatarUri)}
                accessibilityLabel="Profile photo"
              />
            ) : (
              <ProfileAvatar name={sellerName} size={48} />
            )}
          </Pressable>

          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>Hello, {firstName}!</Text>

            <Text style={styles.subtitle}>{currentDate}</Text>
          </View>

          <NotificationBell
            unreadCount={unreadCount}
            loading={notificationsLoading}
            onPress={handleNotifications}
          />
        </View>

        {/* Today's Sales */}

        <View style={styles.salesCard}>
          <View style={styles.salesHeader}>
            <Text style={styles.salesLabel}>Today's sales</Text>

            <TrendingUp size={24} color={Colors.white} />
          </View>

          <Text style={styles.salesAmount}>{formatCurrency(totalSales)}</Text>

          <View style={styles.salesDivider} />

          <View style={styles.salesStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Gross profit</Text>

              <Text style={styles.statValue}>
                {formatCurrency(grossProfit)}
              </Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Transactions</Text>

              <Text style={styles.statValue}>{transactionCount}</Text>
            </View>
          </View>
        </View>

        {/* Start Sale */}

        <Button
          title="Start a sale"
          onPress={() => router.push("/cashier")}
          icon={<ShoppingCart size={22} color={Colors.white} />}
        />

        {/* Low Stock Section */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Low stock</Text>

            <Pressable
              onPress={() => router.push("/products")}
              accessibilityRole="button"
              style={styles.viewAllButton}
            >
              <Text style={styles.viewAllText}>View all</Text>

              <ChevronRight size={18} color={Colors.primary} />
            </Pressable>
          </View>

          <Card>
            {lowStockProducts.length === 0 ? (
              <View style={styles.emptyState}>
                <Package size={32} color={Colors.primary} />

                <Text style={styles.emptyTitle}>You're well stocked!</Text>

                <Text style={styles.emptyDescription}>
                  No products need restocking.
                </Text>
              </View>
            ) : (
              lowStockProducts.slice(0, 3).map((product, index) => (
                <View key={product.id}>
                  {index > 0 && <View style={styles.divider} />}

                  <Pressable
                    onPress={() => router.push("/products")}
                    accessibilityRole="button"
                    style={styles.productRow}
                  >
                    <ProductAvatar
                      name={product.name}
                      category={product.category}
                      imageUri={product.imageUri}
                      size={48}
                    />

                    <View style={styles.rowDetails}>
                      <Text style={styles.rowTitle}>{product.name}</Text>

                      <Text style={styles.rowSubtitle}>{product.category}</Text>
                    </View>

                    <View
                      style={[
                        styles.stockBadge,
                        product.stock === 0 && styles.outOfStockBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stockText,
                          product.stock === 0 && styles.outOfStockText,
                        ]}
                      >
                        {product.stock === 0
                          ? "Out of stock"
                          : `${product.stock} left`}
                      </Text>
                    </View>
                  </Pressable>
                </View>
              ))
            )}
          </Card>
        </View>

        {/* Latest Sales */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Latest sales</Text>

            <Pressable
              onPress={() => router.push("/reports")}
              accessibilityRole="button"
              style={styles.viewAllButton}
            >
              <Text style={styles.viewAllText}>View all</Text>

              <ChevronRight size={18} color={Colors.primary} />
            </Pressable>
          </View>

          <Card>
            {latestSales.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.receiptIcon}>
                  <Receipt size={26} color={Colors.primary} />
                </View>

                <Text style={styles.emptyTitle}>No sales yet</Text>

                <Text style={styles.emptyDescription}>
                  Your completed transactions will appear here.
                </Text>

                <Pressable
                  onPress={() => router.push("/cashier")}
                  style={styles.viewAllButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.viewAllText}>Start your first sale</Text>

                  <ArrowRight size={18} color={Colors.primary} />
                </Pressable>
              </View>
            ) : (
              latestSales.map((sale, index) => (
                <View key={sale.id}>
                  {index > 0 && <View style={styles.divider} />}

                  <Pressable
                    onPress={() => router.push("/reports")}
                    accessibilityRole="button"
                    style={styles.productRow}
                  >
                    <View style={styles.receiptIcon}>
                      <Receipt size={22} color={Colors.primary} />
                    </View>

                    <View style={styles.rowDetails}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        Sale #{sale.id.split("-").pop()}
                      </Text>

                      <Text style={styles.rowSubtitle}>
                        {formatSaleTime(sale.createdAt)}
                        {" Â· "}Cash
                      </Text>
                    </View>

                    <Text style={styles.transactionAmount}>
                      {formatCurrency(sale.totalAmount)}
                    </Text>
                  </Pressable>
                </View>
              ))
            )}
          </Card>
        </View>

        {/* Footer */}

        <View style={styles.footer}>
          <Sprout size={18} color={Colors.primary} />

          <Text style={styles.footerText}>Small steps, big growth.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  scrollContent: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  profileImage: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight,
  },

  greetingContainer: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  greeting: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  salesCard: {
    backgroundColor: Colors.darkGreen,
    borderRadius: Radius.xxl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },

  salesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },

  salesLabel: {
    flex: 1,
    fontSize: Typography.size.md,
    color: "#DCE8DF",
  },

  salesAmount: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
    fontVariant: ["tabular-nums"],
  },

  salesDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  salesStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },

  statItem: {
    flex: 1,
    minWidth: 110,
    gap: Spacing.xs,
  },

  statLabel: {
    fontSize: Typography.size.sm,
    color: "#DCE8DF",
  },

  statValue: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
  },

  section: {
    gap: Spacing.sm,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  viewAllButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
  },

  viewAllText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  productRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  rowDetails: {
    flex: 1,
    minWidth: 80,
    gap: Spacing.xxs,
  },

  rowTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  rowSubtitle: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  stockBadge: {
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  stockText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: Colors.warning,
  },

  outOfStockBadge: {
    backgroundColor: Colors.errorLight,
  },

  outOfStockText: {
    color: Colors.error,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  receiptIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  transactionAmount: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },

  emptyTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },

  footerText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },
});

