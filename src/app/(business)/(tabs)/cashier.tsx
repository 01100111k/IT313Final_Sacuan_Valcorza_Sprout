import { useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { PackageSearch, Search, X } from "lucide-react-native";

import CashierProductCard from "../../../components/CashierProductCard";

import CartButton from "../../../components/CartButton";

import CartModal from "../../../components/CartModal";

import CheckoutModal from "../../../components/CheckoutModal";

import ReceiptModal from "../../../components/ReceiptModal";

import { useBusiness } from "../../../context/BusinessContext";

import { Product, ProductCategory } from "../../../types/product";

import { CartItem, CartQuantities } from "../../../types/cart";

import { Sale } from "../../../types/sale";

import { Colors } from "../../../constants/colors";
import { Radius, Spacing } from "../../../constants/spacing";
import { Typography } from "../../../constants/typography";

type CategoryFilter = "All" | ProductCategory;

const categories: CategoryFilter[] = ["All", "Food", "Drinks", "Item"];

export default function CashierScreen() {
  const { width, fontScale } = useWindowDimensions();

  const { products, loading, storageError, completeSale } = useBusiness();

  const [search, setSearch] = useState("");

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("All");

  const [cart, setCart] = useState<CartQuantities>({});

  const [cartVisible, setCartVisible] = useState(false);

  const [checkoutVisible, setCheckoutVisible] = useState(false);

  const [receiptVisible, setReceiptVisible] = useState(false);

  const [completedSale, setCompletedSale] = useState<Sale | null>(null);

  const [processing, setProcessing] = useState(false);

  const processingRef = useRef(false);

  // Responsive column count.

  const columnCount =
    width >= 650 && fontScale <= 1.3
      ? 3
      : width < 320 || fontScale > 1.3
        ? 1
        : 2;

  // Live product search and category filters.

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(query);

      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  // Responsive product rows.

  const productRows = useMemo(() => {
    const rows: Product[][] = [];

    for (let index = 0; index < filteredProducts.length; index += columnCount) {
      rows.push(filteredProducts.slice(index, index + columnCount));
    }

    return rows;
  }, [filteredProducts, columnCount]);

  // Convert cart quantities into cart items.

  const cartItems = useMemo<CartItem[]>(() => {
    return products
      .filter((product) => (cart[product.id] || 0) > 0)
      .map((product) => ({
        product,
        quantity: cart[product.id],
      }));
  }, [products, cart]);

  const cartItemCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  // Add or increase product quantity.

  const handleIncrease = (productId: string) => {
    if (processingRef.current) return;

    const product = products.find((item) => item.id === productId);

    if (!product) return;

    setCart((previous) => {
      const currentQuantity = previous[productId] || 0;

      if (currentQuantity >= product.stock) {
        return previous;
      }

      return {
        ...previous,
        [productId]: currentQuantity + 1,
      };
    });
  };

  // Decrease product quantity.

  const handleDecrease = (productId: string) => {
    if (processingRef.current) return;

    setCart((previous) => {
      const currentQuantity = previous[productId] || 0;

      if (currentQuantity <= 0) {
        return previous;
      }

      const updatedCart = { ...previous };

      if (currentQuantity === 1) {
        delete updatedCart[productId];
      } else {
        updatedCart[productId] = currentQuantity - 1;
      }

      return updatedCart;
    });
  };

  // Remove a product completely.

  const handleRemove = (productId: string) => {
    if (processingRef.current) return;

    setCart((previous) => {
      const updatedCart = { ...previous };

      delete updatedCart[productId];

      return updatedCart;
    });
  };

  // Clear all cart items.

  const handleClearCart = () => {
    if (processingRef.current) return;

    setCart({});
  };

  // Open the shopping cart.

  const handleOpenCart = () => {
    if (processingRef.current) return;

    Keyboard.dismiss();
    setCartVisible(true);
  };

  // Close the shopping cart.

  const handleCloseCart = () => {
    if (processingRef.current) return;

    setCartVisible(false);
  };

  // Proceed to checkout.

  const handleCheckout = () => {
    if (cartItemCount === 0 || processingRef.current) {
      return;
    }

    Keyboard.dismiss();

    setCartVisible(false);
    setCheckoutVisible(true);
  };

  // Return to the shopping cart.

  const handleCloseCheckout = () => {
    if (processingRef.current) return;

    setCheckoutVisible(false);
    setCartVisible(true);
  };

  // Complete and save the sale.

  const handleCompleteSale = async (cashReceived: number, _change: number) => {
    if (cartItemCount === 0 || processingRef.current) {
      return;
    }

    processingRef.current = true;
    setProcessing(true);

    try {
      const sale = await completeSale(cart, cashReceived);

      // Preserve the completed transaction
      // for the receipt.

      setCompletedSale(sale);

      // Clear the current sale.

      setCart({});
      setSearch("");
      setSelectedCategory("All");

      // Close checkout and display receipt.

      setCheckoutVisible(false);
      setCartVisible(false);
      setReceiptVisible(true);
    } catch (error) {
      Alert.alert(
        "Unable to complete sale",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // Close the receipt and start a new sale.

  const handleCloseReceipt = () => {
    setReceiptVisible(false);
    setCompletedSale(null);
    setCart({});
    setSearch("");
    setSelectedCategory("All");
  };

  // Reset search and category filters.

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
  };

  // Loading state.

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />

          <Text style={styles.subtitle}>Loading your products...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Storage error state.

  if (storageError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <Text style={styles.emptyTitle}>Unable to load products</Text>

          <Text style={styles.emptyDescription}>{storageError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.screenContent}>
        {/* Cashier Header */}

        <View style={styles.header}>
          <View style={styles.heading}>
            <Text style={styles.title}>Cashier</Text>

            <Text style={styles.subtitle}>
              Select products to start a sale.
            </Text>
          </View>

          <CartButton itemCount={cartItemCount} onPress={handleOpenCart} />
        </View>

        {/* Product Search */}

        <View style={styles.searchContainer}>
          <Search size={20} color={Colors.textSecondary} />

          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => Keyboard.dismiss()}
            placeholder="Search products..."
            placeholderTextColor={Colors.placeholder}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search products"
            style={styles.searchInput}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearSearchButton}
            >
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Category Filters */}

        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.categoryContainer}
          >
            {categories.map((category) => {
              const active = selectedCategory === category;

              return (
                <Pressable
                  key={category}
                  onPress={() => setSelectedCategory(category)}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: active,
                  }}
                  style={[
                    styles.categoryButton,
                    active && styles.activeCategory,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      active && styles.activeCategoryText,
                    ]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Product Count */}

        <Text style={styles.resultCount}>
          {filteredProducts.length}{" "}
          {filteredProducts.length === 1 ? "product" : "products"} found
        </Text>

        {/* Responsive Product Grid */}

        <ScrollView
          style={styles.productScroll}
          contentContainerStyle={styles.productScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {filteredProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <PackageSearch size={36} color={Colors.primary} />
              </View>

              <Text style={styles.emptyTitle}>No products found</Text>

              <Text style={styles.emptyDescription}>
                Try another search or category.
              </Text>

              <Pressable
                onPress={handleResetFilters}
                accessibilityRole="button"
                style={styles.resetButton}
              >
                <Text style={styles.resetText}>Clear filters</Text>
              </Pressable>
            </View>
          ) : (
            productRows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.productRow}>
                {row.map((product) => (
                  <CashierProductCard
                    key={product.id}
                    product={product}
                    quantity={cart[product.id] || 0}
                    onAdd={() => handleIncrease(product.id)}
                  />
                ))}

                {Array.from({
                  length: columnCount - row.length,
                }).map((_, index) => (
                  <View key={`empty-${index}`} style={styles.emptyColumn} />
                ))}
              </View>
            ))
          )}
        </ScrollView>

        {/* Shopping Cart Modal */}

        <CartModal
          visible={cartVisible}
          items={cartItems}
          onClose={handleCloseCart}
          onIncrease={handleIncrease}
          onDecrease={handleDecrease}
          onRemove={handleRemove}
          onClear={handleClearCart}
          onCheckout={handleCheckout}
        />

        {/* Checkout Modal */}

        <CheckoutModal
          visible={checkoutVisible}
          items={cartItems}
          onClose={handleCloseCheckout}
          onComplete={handleCompleteSale}
        />

        {/* Digital Receipt Modal */}

        <ReceiptModal
          visible={receiptVisible}
          sale={completedSale}
          onClose={handleCloseReceipt}
        />

        {/* Processing Overlay */}

        {processing && !checkoutVisible && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  screenContent: {
    flex: 1,
    width: "100%",
    maxWidth: 850,
    alignSelf: "center",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.md,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },

  heading: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    minHeight: 50,
    gap: Spacing.xs,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: Typography.size.md,
    color: Colors.darkGreen,
    paddingVertical: Spacing.sm,
  },

  clearSearchButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  categoryContainer: {
    gap: Spacing.xs,
  },

  categoryButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  activeCategory: {
    backgroundColor: Colors.primary,
  },

  categoryText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.textSecondary,
  },

  activeCategoryText: {
    color: Colors.white,
  },

  resultCount: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  productScroll: {
    flex: 1,
  },

  productScrollContent: {
    flexGrow: 1,
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },

  productRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Spacing.sm,
  },

  emptyColumn: {
    flex: 1,
  },

  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },

  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  resetButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
  },

  resetText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },

  processingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(255,255,255,0.8)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
});

