import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuth } from "../hooks/useAuth";
import { getAccountStorageKey } from "../utils/accountStorage";

import { CartQuantities } from "../types/cart";
import { Product } from "../types/product";
import { Sale } from "../types/sale";

import { createSale } from "../utils/saleCalculations";

type BusinessData = {
  products: Product[];
  sales: Sale[];
};

export type NewProductInput = Omit<Product, "id">;

export type UpdateProductInput = NewProductInput;

type BusinessContextType = {
  products: Product[];
  sales: Sale[];
  loading: boolean;
  storageError: string | null;

  addProduct: (input: NewProductInput) => Promise<Product>;

  updateProduct: (
    productId: string,
    input: UpdateProductInput,
  ) => Promise<Product>;

  restockProduct: (productId: string, quantity: number) => Promise<Product>;

  deleteProduct: (productId: string) => Promise<void>;

  completeSale: (cart: CartQuantities, cashReceived: number) => Promise<Sale>;
};

const BusinessContext = createContext<BusinessContextType | undefined>(
  undefined,
);

const initialData: BusinessData = {
  products: [],
  sales: [],
};

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  return (
    <AccountBusinessProvider key={userId ?? "signed-out"} userId={userId}>
      {children}
    </AccountBusinessProvider>
  );
}

function AccountBusinessProvider({
  children,
  userId,
}: {
  children: ReactNode;
  userId: string | null;
}) {
  const storageKey = userId ? getAccountStorageKey(userId, "business") : null;
  const mountedRef = useRef(false);
  const [data, setData] = useState<BusinessData>(initialData);

  const [loading, setLoading] = useState(true);

  const [storageError, setStorageError] = useState<string | null>(null);

  const dataRef = useRef(initialData);
  const readyRef = useRef(false);
  const processingRef = useRef(false);

  // Load saved business data.

  useEffect(() => {
    let active = true;
    mountedRef.current = true;
    readyRef.current = false;

    const loadData = async () => {
      try {
        if (!storageKey) return;
        const storedData = await AsyncStorage.getItem(storageKey);

        let loadedData = initialData;

        if (storedData) {
          const parsed = JSON.parse(storedData);

          if (
            !parsed ||
            !Array.isArray(parsed.products) ||
            !Array.isArray(parsed.sales)
          ) {
            throw new Error("Invalid saved business data.");
          }

          loadedData = parsed;
        }

        if (!active) return;

        dataRef.current = loadedData;
        setData(loadedData);
        readyRef.current = true;
      } catch (error) {
        if (!active) return;

        console.warn("Unable to load business data:", error);

        setStorageError(
          "Unable to load saved business data. Restart the app and try again.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
      mountedRef.current = false;
      readyRef.current = false;
    };
  }, [storageKey]);

  // Check if business data is ready.

  const ensureReady = () => {
    if (!storageKey || !mountedRef.current || !readyRef.current) {
      throw new Error("Business data is not ready.");
    }

    if (processingRef.current) {
      throw new Error(
        "Another operation is being processed. Please try again.",
      );
    }
  };

  // Save business data.

  const saveBusinessData = async (updatedData: BusinessData): Promise<void> => {
    if (!storageKey || !mountedRef.current || !readyRef.current) {
      throw new Error("Business account is unavailable.");
    }
    await AsyncStorage.setItem(storageKey, JSON.stringify(updatedData));

    dataRef.current = updatedData;
    if (mountedRef.current) setData(updatedData);
  };

  // Normalize product names.

  const normalizeName = (name: string): string => {
    return name.trim().replace(/\s+/g, " ");
  };

  // Validate product information.

  const validateProduct = (input: NewProductInput): NewProductInput => {
    const name = normalizeName(input.name);

    if (!name) {
      throw new Error("Product name is required.");
    }

    if (name.length > 100) {
      throw new Error("Product name must not exceed 100 characters.");
    }

    if (!["Food", "Drinks", "Item"].includes(input.category)) {
      throw new Error("Please select a valid category.");
    }

    if (!Number.isFinite(input.sellingPrice) || input.sellingPrice <= 0) {
      throw new Error("Selling price must be greater than zero.");
    }

    if (!Number.isFinite(input.unitCost) || input.unitCost < 0) {
      throw new Error("Unit cost cannot be negative.");
    }

    const sellingPrice = Math.round(input.sellingPrice * 100) / 100;

    const unitCost = Math.round(input.unitCost * 100) / 100;

    if (
      !Number.isSafeInteger(Math.round(sellingPrice * 100)) ||
      !Number.isSafeInteger(Math.round(unitCost * 100)) ||
      sellingPrice <= 0
    ) {
      throw new Error("Please enter valid monetary amounts.");
    }

    if (!Number.isSafeInteger(input.stock) || input.stock < 0) {
      throw new Error("Stock must be a non-negative whole number.");
    }

    if (!Number.isSafeInteger(input.threshold) || input.threshold < 0) {
      throw new Error(
        "Low-stock threshold must be a non-negative whole number.",
      );
    }

    return {
      name,
      category: input.category,
      sellingPrice,
      unitCost,
      stock: input.stock,
      threshold: input.threshold,
      imageUri: input.imageUri?.trim() || null,
    };
  };

  // Check for duplicate product names.

  const checkDuplicateName = (
    products: Product[],
    name: string,
    excludedProductId?: string,
  ) => {
    const normalizedName = normalizeName(name).toLowerCase();

    const duplicate = products.some(
      (product) =>
        product.id !== excludedProductId &&
        normalizeName(product.name).toLowerCase() === normalizedName,
    );

    if (duplicate) {
      throw new Error("A product with this name already exists.");
    }
  };

  // Add a new product.

  const addProduct = async (input: NewProductInput): Promise<Product> => {
    ensureReady();

    processingRef.current = true;

    try {
      const currentData = dataRef.current;

      const validatedProduct = validateProduct(input);

      checkDuplicateName(currentData.products, validatedProduct.name);

      const baseId = `PRD-${Date.now()}`;

      let productId = baseId;
      let suffix = 1;

      // Avoid reusing IDs from current
      // products or historical sales.

      const idExists = (id: string) =>
        currentData.products.some((product) => product.id === id) ||
        currentData.sales.some((sale) =>
          sale.items.some((item) => item.productId === id),
        );

      while (idExists(productId)) {
        productId = `${baseId}-${suffix}`;
        suffix += 1;
      }

      const newProduct: Product = {
        id: productId,
        ...validatedProduct,
      };

      const updatedData: BusinessData = {
        products: [...currentData.products, newProduct],
        sales: currentData.sales,
      };

      await saveBusinessData(updatedData);

      return newProduct;
    } finally {
      processingRef.current = false;
    }
  };

  // Update an existing product.

  const updateProduct = async (
    productId: string,
    input: UpdateProductInput,
  ): Promise<Product> => {
    ensureReady();

    processingRef.current = true;

    try {
      const currentData = dataRef.current;

      const existingProduct = currentData.products.find(
        (product) => product.id === productId,
      );

      if (!existingProduct) {
        throw new Error("The selected product no longer exists.");
      }

      const validatedProduct = validateProduct(input);

      // Exclude the current product when
      // checking for duplicate names.

      checkDuplicateName(
        currentData.products,
        validatedProduct.name,
        productId,
      );

      // Preserve the original product ID.

      const updatedProduct: Product = {
        id: existingProduct.id,
        ...validatedProduct,
      };

      const updatedProducts = currentData.products.map((product) =>
        product.id === productId ? updatedProduct : product,
      );

      const updatedData: BusinessData = {
        products: updatedProducts,

        // Historical sales remain unchanged.

        sales: currentData.sales,
      };

      await saveBusinessData(updatedData);

      return updatedProduct;
    } finally {
      processingRef.current = false;
    }
  };

  // Restock an existing product.

  const restockProduct = async (
    productId: string,
    quantity: number,
  ): Promise<Product> => {
    ensureReady();

    processingRef.current = true;

    try {
      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        throw new Error("Restock quantity must be a positive whole number.");
      }

      const currentData = dataRef.current;

      const existingProduct = currentData.products.find(
        (product) => product.id === productId,
      );

      if (!existingProduct) {
        throw new Error("The selected product no longer exists.");
      }

      const newStock = existingProduct.stock + quantity;

      if (!Number.isSafeInteger(newStock)) {
        throw new Error("The resulting stock quantity is too large.");
      }

      const updatedProduct: Product = {
        ...existingProduct,
        stock: newStock,
      };

      const updatedProducts = currentData.products.map((product) =>
        product.id === productId ? updatedProduct : product,
      );

      const updatedData: BusinessData = {
        products: updatedProducts,
        sales: currentData.sales,
      };

      await saveBusinessData(updatedData);

      return updatedProduct;
    } finally {
      processingRef.current = false;
    }
  };

  // Delete an existing product.

  const deleteProduct = async (productId: string): Promise<void> => {
    ensureReady();

    processingRef.current = true;

    try {
      const currentData = dataRef.current;

      const existingProduct = currentData.products.find(
        (product) => product.id === productId,
      );

      if (!existingProduct) {
        throw new Error("The selected product no longer exists.");
      }

      // Remove only the selected product.

      const updatedProducts = currentData.products.filter(
        (product) => product.id !== productId,
      );

      const updatedData: BusinessData = {
        products: updatedProducts,

        // Do not delete historical sales.

        sales: currentData.sales,
      };

      await saveBusinessData(updatedData);
    } finally {
      processingRef.current = false;
    }
  };

  // Complete a sale and deduct inventory.

  const completeSale = async (
    cart: CartQuantities,
    cashReceived: number,
  ): Promise<Sale> => {
    ensureReady();

    processingRef.current = true;

    try {
      const currentData = dataRef.current;

      const entries = Object.entries(cart);

      if (entries.length === 0) {
        throw new Error("The cart is empty.");
      }

      // Validate quantities against
      // the current inventory.

      const cartItems = entries.map(([productId, quantity]) => {
        const product = currentData.products.find(
          (item) => item.id === productId,
        );

        if (!product) {
          throw new Error("A selected product no longer exists.");
        }

        if (
          !Number.isInteger(quantity) ||
          quantity <= 0 ||
          quantity > product.stock
        ) {
          throw new Error(`Insufficient stock for ${product.name}.`);
        }

        return {
          product,
          quantity,
        };
      });

      const saleId = `SPR-${Date.now()}-${currentData.sales.length + 1}`;

      const sale = createSale(cartItems, cashReceived, saleId);

      // Deduct sold quantities.

      const updatedProducts = currentData.products.map((product) => ({
        ...product,
        stock: product.stock - (cart[product.id] || 0),
      }));

      const updatedData: BusinessData = {
        products: updatedProducts,
        sales: [sale, ...currentData.sales],
      };

      // Save inventory and sales together.

      await saveBusinessData(updatedData);

      return sale;
    } finally {
      processingRef.current = false;
    }
  };

  return (
    <BusinessContext.Provider
      value={{
        products: data.products,
        sales: data.sales,
        loading,
        storageError,
        addProduct,
        updateProduct,
        restockProduct,
        deleteProduct,
        completeSale,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const context = useContext(BusinessContext);

  if (!context) {
    throw new Error("useBusiness must be used inside BusinessProvider.");
  }

  return context;
}
