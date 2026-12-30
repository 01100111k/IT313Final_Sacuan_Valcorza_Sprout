import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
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

import {
  ListFilter,
  Package,
  PackageSearch,
  Plus,
  Search,
  TriangleAlert,
  X,
} from "lucide-react-native";

import Button from "../../../components/Button";
import DeleteProductModal from "../../../components/DeleteProductModal";
import ProductActionsModal from "../../../components/ProductActionsModal";
import ProductFormModal from "../../../components/ProductFormModal";
import ProductListCard from "../../../components/ProductListCard";
import RestockModal from "../../../components/RestockModal";

import {
  useBusiness,
  type NewProductInput,
} from "../../../context/BusinessContext";

import { Product, ProductCategory } from "../../../types/product";

import useSettings from "../../../hooks/useSettings";
import {
  initialProductFormValues,
  toProductFormValues,
  type ProductFormValues,
} from "../../../utils/productValidation";

import { deleteProductImage } from "../../../services/productImageService";

import { Colors } from "../../../constants/colors";
import { Radius, Spacing } from "../../../constants/spacing";
import { Typography } from "../../../constants/typography";

type CategoryFilter = "All" | ProductCategory;

type StockFilter = "All stock" | "In stock" | "Low stock" | "Out of stock";

type ActiveModal = "none" | "add" | "manage" | "edit" | "restock" | "delete";

const categories: CategoryFilter[] = ["All", "Food", "Drinks", "Item"];

const stockFilters: StockFilter[] = [
  "All stock",
  "In stock",
  "Low stock",
  "Out of stock",
];

export default function ProductsScreen() {
  const { width, fontScale } = useWindowDimensions();

  const {
    products,
    loading,
    storageError,
    addProduct,
    updateProduct,
    restockProduct,
    deleteProduct,
  } = useBusiness();

  const {
    defaultLowStockThreshold,
    loading: settingsLoading,
    saving: settingsSaving,
    storageError: settingsError,
  } = useSettings();
  const [addInitialValues, setAddInitialValues] = useState<ProductFormValues>(
    initialProductFormValues,
  );

  const [search, setSearch] = useState("");

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("All");

  const [selectedStock, setSelectedStock] = useState<StockFilter>("All stock");

  const [showStockFilters, setShowStockFilters] = useState(false);

  const [activeModal, setActiveModal] = useState<ActiveModal>("none");

  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );

  const compactLayout = width < 360 || fontScale > 1.3;

  // Retrieve the latest selected product.

  const selectedProduct = useMemo(() => {
    return products.find((product) => product.id === selectedProductId) ?? null;
  }, [products, selectedProductId]);

  // Prepare existing values for editing.

  const editInitialValues = useMemo(() => {
    return selectedProduct ? toProductFormValues(selectedProduct) : undefined;
  }, [selectedProduct]);

  // Inventory summary.

  const inventorySummary = useMemo(() => {
    return {
      total: products.length,

      lowStock: products.filter(
        (product) => product.stock > 0 && product.stock <= product.threshold,
      ).length,

      outOfStock: products.filter((product) => product.stock <= 0).length,
    };
  }, [products]);

  // Search and filter products.

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter((product) => {
        const matchesSearch = product.name.toLowerCase().includes(query);

        const matchesCategory =
          selectedCategory === "All" || product.category === selectedCategory;

        let matchesStock = true;

        switch (selectedStock) {
          case "In stock":
            matchesStock = product.stock > product.threshold;
            break;

          case "Low stock":
            matchesStock =
              product.stock > 0 && product.stock <= product.threshold;
            break;

          case "Out of stock":
            matchesStock = product.stock <= 0;
            break;

          default:
            matchesStock = true;
        }

        return matchesSearch && matchesCategory && matchesStock;
      })
      .sort((first, second) => first.name.localeCompare(second.name));
  }, [products, search, selectedCategory, selectedStock]);

  // Reset filters.

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setSelectedStock("All stock");
    setShowStockFilters(false);
  };

  // Close the current modal.

  const handleCloseModal = () => {
    Keyboard.dismiss();

    setActiveModal("none");
    setSelectedProductId(null);
  };

  // Open Add Product.

  const handleAddProduct = () => {
    Keyboard.dismiss();

    if (settingsLoading || settingsSaving || settingsError) {
      Alert.alert(
        "Settings unavailable",
        settingsError
          ? "Open Settings and retry loading before adding a product."
          : "Please wait for your settings to finish loading or saving.",
      );
      return;
    }

    setAddInitialValues({
      ...initialProductFormValues,
      threshold: String(defaultLowStockThreshold),
    });

    setSelectedProductId(null);
    setActiveModal("add");
  };

  // Save a new product.

  const handleSaveProduct = async (input: NewProductInput): Promise<void> => {
    await addProduct(input);

    handleResetFilters();
  };

  // Open the product management menu.

  const handleManageProduct = (product: Product) => {
    Keyboard.dismiss();

    setSelectedProductId(product.id);
    setActiveModal("manage");
  };

  // Open Edit Product.

  const handleEditProduct = () => {
    if (!selectedProduct) return;

    setActiveModal("edit");
  };

  // Save edited product information.

  const handleUpdateProduct = async (input: NewProductInput): Promise<void> => {
    if (!selectedProductId) {
      throw new Error("No product selected.");
    }

    await updateProduct(selectedProductId, input);

    handleResetFilters();
  };

  // Open Restock Product.

  const handleOpenRestock = () => {
    if (!selectedProduct) return;

    setActiveModal("restock");
  };

  // Save additional stock.

  const handleRestockProduct = async (
    productId: string,
    quantity: number,
  ): Promise<void> => {
    await restockProduct(productId, quantity);

    handleResetFilters();
  };

  // Open Delete Product confirmation.

  const handleOpenDelete = () => {
    if (!selectedProduct) return;

    setActiveModal("delete");
  };

  // Delete product and clean up its photo.

  const handleDeleteProduct = async (productId: string): Promise<void> => {
    const productToDelete = products.find(
      (product) => product.id === productId,
    );

    if (!productToDelete) {
      throw new Error("The selected product no longer exists.");
    }

    const imageUri = productToDelete.imageUri;

    // Save the inventory changes first.

    await deleteProduct(productId);

    // Clean up the photo only after
    // successful product deletion.

    if (imageUri) {
      const imageStillUsed = products.some(
        (product) => product.id !== productId && product.imageUri === imageUri,
      );

      if (!imageStillUsed) {
        try {
          await deleteProductImage(imageUri);
        } catch (error) {
          console.warn("Unable to remove unused product photo:", error);
        }
      }
    }

    handleResetFilters();
  };

  // Apply inventory summary filter.

  const handleSummaryFilter = (filter: StockFilter) => {
    Keyboard.dismiss();

    setSearch("");
    setSelectedCategory("All");
    setSelectedStock(filter);
    setShowStockFilters(true);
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
          <TriangleAlert size={40} color={Colors.error} />

          <Text style={styles.emptyTitle}>Unable to load products</Text>

          <Text style={styles.emptyDescription}>{storageError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.screenContent}>
        <FlatList<Product>
          data={filteredProducts}
          keyExtractor={(product) => product.id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* Products Header */}

              <View style={styles.header}>
                <View style={styles.heading}>
                  <Text style={styles.title}>Products</Text>

                  <Text style={styles.subtitle}>
                    Manage your campus collection.
                  </Text>
                </View>

                <Pressable
                  onPress={handleAddProduct}
                  accessibilityRole="button"
                  accessibilityLabel="Add product"
                  style={({ pressed }) => [
                    styles.addButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Plus size={20} color={Colors.white} />

                  <Text style={styles.addText}>Add</Text>
                </Pressable>
              </View>

              {/* Inventory Summary */}

              <View
                style={[
                  styles.summaryContainer,
                  compactLayout && styles.compactSummary,
                ]}
              >
                <Pressable
                  onPress={() => handleSummaryFilter("All stock")}
                  accessibilityRole="button"
                  accessibilityLabel={`All products, ${inventorySummary.total}`}
                  style={[
                    styles.summaryCard,
                    compactLayout && styles.compactSummaryCard,
                  ]}
                >
                  <Package size={20} color={Colors.primary} />

                  <Text
                    style={[styles.summaryValue, { color: Colors.darkGreen }]}
                  >
                    {inventorySummary.total}
                  </Text>

                  <Text style={styles.summaryLabel}>Products</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSummaryFilter("Low stock")}
                  accessibilityRole="button"
                  accessibilityLabel={`Low stock products, ${inventorySummary.lowStock}`}
                  style={[
                    styles.summaryCard,
                    compactLayout && styles.compactSummaryCard,
                  ]}
                >
                  <TriangleAlert size={20} color={Colors.warning} />

                  <Text
                    style={[styles.summaryValue, { color: Colors.warning }]}
                  >
                    {inventorySummary.lowStock}
                  </Text>

                  <Text style={styles.summaryLabel}>Low stock</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSummaryFilter("Out of stock")}
                  accessibilityRole="button"
                  accessibilityLabel={`Out of stock products, ${inventorySummary.outOfStock}`}
                  style={[
                    styles.summaryCard,
                    compactLayout && styles.compactSummaryCard,
                  ]}
                >
                  <Package size={20} color={Colors.error} />

                  <Text style={[styles.summaryValue, { color: Colors.error }]}>
                    {inventorySummary.outOfStock}
                  </Text>

                  <Text style={styles.summaryLabel}>Out of stock</Text>
                </Pressable>
              </View>

              {/* Search */}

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

              {/* Stock Filter */}

              <View style={styles.filterRow}>
                <Text style={styles.resultCount}>
                  {filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? "product" : "products"} found
                </Text>

                <Pressable
                  onPress={() => {
                    Keyboard.dismiss();

                    setShowStockFilters((previous) => !previous);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Filter by stock"
                  accessibilityState={{
                    expanded: showStockFilters,
                  }}
                  style={[
                    styles.filterButton,
                    selectedStock !== "All stock" &&
                      styles.selectedFilterButton,
                  ]}
                >
                  <ListFilter size={18} color={Colors.primary} />

                  <Text style={styles.filterText}>
                    {selectedStock === "All stock" ? "Stock" : selectedStock}
                  </Text>
                </Pressable>
              </View>

              {showStockFilters && (
                <View style={styles.stockFilters}>
                  {stockFilters.map((filter) => {
                    const active = selectedStock === filter;

                    return (
                      <Pressable
                        key={filter}
                        onPress={() => setSelectedStock(filter)}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: active,
                        }}
                        style={[
                          styles.stockFilterButton,
                          active && styles.activeCategory,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockFilterText,
                            active && styles.activeCategoryText,
                          ]}
                        >
                          {filter}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <ProductListCard
              product={item}
              onManage={() => handleManageProduct(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <PackageSearch size={36} color={Colors.primary} />
              </View>

              <Text style={styles.emptyTitle}>
                {products.length === 0
                  ? "No products yet"
                  : "No products found"}
              </Text>

              <Text style={styles.emptyDescription}>
                {products.length === 0
                  ? "Add your first product to start growing your shop."
                  : "Try another search or change your filters."}
              </Text>

              <Button
                title={products.length === 0 ? "Add product" : "Clear filters"}
                variant={products.length === 0 ? "primary" : "outline"}
                onPress={
                  products.length === 0 ? handleAddProduct : handleResetFilters
                }
              />
            </View>
          }
          ListFooterComponent={
            <View>
              {filteredProducts.length > 0 && (
                <Text style={styles.footer}>
                  Keep your inventory up to date.
                </Text>
              )}
            </View>
          }
        />
      </View>

      {/* Add Product Modal */}

      {activeModal === "add" && (
        <ProductFormModal
          visible
          mode="add"
          initialValues={addInitialValues}
          onClose={handleCloseModal}
          onSubmit={handleSaveProduct}
        />
      )}

      {/* Product Management Menu */}

      {activeModal === "manage" && (
        <ProductActionsModal
          visible
          product={selectedProduct}
          onClose={handleCloseModal}
          onEdit={handleEditProduct}
          onRestock={handleOpenRestock}
          onDelete={handleOpenDelete}
        />
      )}

      {/* Edit Product Modal */}

      {activeModal === "edit" && selectedProduct && editInitialValues && (
        <ProductFormModal
          key={selectedProduct.id}
          visible
          mode="edit"
          initialValues={editInitialValues}
          onClose={handleCloseModal}
          onSubmit={handleUpdateProduct}
        />
      )}

      {/* Restock Product Modal */}

      {activeModal === "restock" && (
        <RestockModal
          visible
          product={selectedProduct}
          onClose={handleCloseModal}
          onSubmit={handleRestockProduct}
        />
      )}

      {/* Delete Product Modal */}

      {activeModal === "delete" && (
        <DeleteProductModal
          visible
          product={selectedProduct}
          onClose={handleCloseModal}
          onConfirm={handleDeleteProduct}
        />
      )}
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
    maxWidth: 720,
    alignSelf: "center",
  },

  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },

  listHeader: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  heading: {
    flex: 1,
    minWidth: 120,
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

  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    gap: Spacing.xs,
  },

  addText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.white,
  },

  pressed: {
    opacity: 0.7,
  },

  summaryContainer: {
    flexDirection: "row",
    gap: Spacing.xs,
  },

  compactSummary: {
    flexDirection: "column",
  },

  summaryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },

  compactSummaryCard: {
    flex: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  summaryValue: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    fontVariant: ["tabular-nums"],
  },

  summaryLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    flexShrink: 1,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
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

  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  resultCount: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    flexShrink: 1,
  },

  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.md,
    gap: Spacing.xs,
  },

  selectedFilterButton: {
    backgroundColor: Colors.primaryLight,
  },

  filterText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  stockFilters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  stockFilterButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  stockFilterText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.textSecondary,
  },

  separator: {
    height: Spacing.sm,
  },

  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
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
    lineHeight: 20,
  },

  footer: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.xl,
  },
});

