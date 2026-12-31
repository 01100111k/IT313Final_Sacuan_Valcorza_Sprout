import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { Alert, AppState } from "react-native";

import {
  getCachedCloudProductImageUri,
  getCloudProductImageUri,
  isManagedProductImage,
  PRODUCT_IMAGE_URL_SECONDS,
  removeUnusedCloudProductImage,
  setCloudProductImage,
  uploadCloudProductImage,
  warmCloudProductImageCache,
} from "@/services/productImageService";

import {
  archiveCloudProduct,
  createCloudProduct,
  getCloudProducts,
  mapCloudProduct,
  restockCloudProduct,
  updateCloudProduct,
  type CloudProduct,
} from "@/services/productService";
import {
  completeCloudSale,
  isDefinitiveCheckoutFailure,
  type CloudCheckoutRequest,
} from "@/services/saleService";

import { useAuth } from "@/hooks/useAuth";
import { useBusinessSnapshot } from "@/hooks/useBusinessSnapshot";
import { getAccountStorageKey } from "@/utils/accountStorage";

import { CartQuantities } from "@/types/cart";
import { Product } from "@/types/product";
import { Sale } from "@/types/sale";

import { createSale } from "@/utils/saleCalculations";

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

  // Load everything again after an error.
  reload: () => void;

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

// Cloud activation approved; the legacy provider remains available for backup.
const CLOUD_BUSINESS_ENABLED: boolean = true;

const initialData: BusinessData = {
  products: [],
  sales: [],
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


export function BusinessProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();

  if (CLOUD_BUSINESS_ENABLED && userId) {
    return (
      <CloudAccountBusinessProvider key={userId} userId={userId}>
        {children}
      </CloudAccountBusinessProvider>
    );
  }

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

  const [attempt, setAttempt] = useState(0);

  const reload = () => {
    if (loading) return;

    setLoading(true);
    setStorageError(null);
    setAttempt((previous) => previous + 1);
  };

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
  }, [storageKey, attempt]);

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
        reload,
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

// Cloud provider; the legacy account-specific storage key is never overwritten.
// Cloud image paths are authoritative; local photos are retained for unsynced uploads.
function CloudAccountBusinessProvider({
  children,
  userId,
}: {
  children: ReactNode;
  userId: string;
}) {
  const legacyKey = getAccountStorageKey(userId, "business");
  const imageKey = legacyKey + ":cloud-images-v1";
  const checkoutKey = legacyKey + ":pending-checkout-v1";

  const [data, setData] = useState<BusinessData>(initialData);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  const dataRef = useRef<BusinessData>(initialData);
  const mountedRef = useRef(false);
  const readyRef = useRef(false);
  const processingRef = useRef(false);
  const shopRef = useRef<string | null>(null);
  const imageRef = useRef<Record<string, string>>({});
  const imagePathRef = useRef<Record<string, string | null>>({});
  const signedImagesRef = useRef<Map<string, { uri: string; expiresAt: number }>>(new Map());
  const refreshingImagesRef = useRef(false);
  const pendingSaleRef = useRef<CloudCheckoutRequest | null>(null);
  const pendingAddRef = useRef<{ key: string; id: string } | null>(null);
  const pendingRestockRef = useRef<{ key: string; id: string } | null>(null);

  const publish = (next: BusinessData) => {
    if (!mountedRef.current) return;
    dataRef.current = next;
    setData(next);
  };

  const requireShop = (): string => {
    if (
      !mountedRef.current ||
      !readyRef.current ||
      !shopRef.current
    ) {
      throw new Error("Business data is not ready. Reopen Sprout and try again.");
    }

    if (processingRef.current) {
      throw new Error("Another operation is being processed.");
    }

    return shopRef.current;
  };

  const signedImage = async (path: string): Promise<string> => {
    // Only use cached files after the current seller has loaded an authorized
    // shop and product record. Never expose another shop's cache.
    if (!mountedRef.current || !shopRef.current ||
        !path.startsWith(shopRef.current + "/")) {
      throw new Error("Product image belongs to an unavailable shop.");
    }

    const localUri = await getCachedCloudProductImageUri(path);
    if (!mountedRef.current) throw new Error("Seller session has changed.");
    if (localUri) return localUri;

    const cached = signedImagesRef.current.get(path);
    if (cached && cached.expiresAt > Date.now() + 10 * 60 * 1000) {
      warmCloudProductImageCache(path, cached.uri);
      return cached.uri;
    }

    const uri = await getCloudProductImageUri(path);
    if (!mountedRef.current) throw new Error("Seller session has changed.");

    signedImagesRef.current.set(path, {
      uri,
      expiresAt: Date.now() + PRODUCT_IMAGE_URL_SECONDS * 1000,
    });

    warmCloudProductImageCache(path, uri);
    return uri;
  };

  const toProduct = async (row: CloudProduct): Promise<Product> => {
    imagePathRef.current[row.id] = row.image_path;

    if (row.image_path) {
      try {
        return mapCloudProduct(row, await signedImage(row.image_path));
      } catch {
        // Retain the product even if its private image cannot be fetched.
        return mapCloudProduct(row, null);
      }
    }

    const local = imageRef.current[row.id];
    return mapCloudProduct(row, isManagedProductImage(local) ? local : null);
  };

  const mapProducts = async (rows: CloudProduct[]): Promise<Product[]> => {
    const products: Product[] = [];

    // Bound concurrent storage signing requests.
    for (let i = 0; i < rows.length; i += 10) {
      products.push(...await Promise.all(rows.slice(i, i + 10).map(toProduct)));
    }

    return products;
  };

  const saveImage = async (id: string, uri: string | null) => {
    const next = { ...imageRef.current };

    if (isManagedProductImage(uri)) next[id] = uri;
    else delete next[id];

    imageRef.current = next;

    // Do not turn a committed cloud mutation into an apparent failure
    // because a device-local image reference could not be cached.
    try {
      await AsyncStorage.setItem(imageKey, JSON.stringify(next));
    } catch {
      console.warn("Unable to save the local product image reference.");
    }
  };

  // Product information is already committed at this point. An image failure
  // must not be reported as a failed product creation or trigger duplicate writes.
  const applyCloudImage = async (
    row: CloudProduct,
    requestedUri: string | null,
    expectedPath: string | null,
  ): Promise<CloudProduct> => {
    if (!mountedRef.current) return row;

    if (requestedUri !== null && !isManagedProductImage(requestedUri)) {
      // An existing signed URI represents the current image, not a new file.
      return row;
    }

    if (row.image_path !== expectedPath) {
      Alert.alert("Product saved", "The image changed on another device. Reopen the product and try again.");
      return row;
    }

    try {
      if (requestedUri === null && row.image_path === null) {
        await saveImage(row.id, null);
        return row;
      }

      const nextPath = requestedUri === null
        ? null
        : await uploadCloudProductImage(row.shop_id, row.id, requestedUri);

      const updated = await setCloudProductImage(
        row.shop_id, row.id, nextPath, row.image_path,
      );

      // The cloud path is now authoritative; do not keep a stale local override.
      await saveImage(row.id, null);

      // Only delete a former object after unlinking it successfully.
      // Leave uncertain uploads in storage for later cleanup.
      if (row.image_path && row.image_path !== updated.image_path) {
        signedImagesRef.current.delete(row.image_path);
        await removeUnusedCloudProductImage(row.image_path).catch(() => undefined);
      }

      return updated;
    } catch (error) {
      if (!row.image_path && isManagedProductImage(requestedUri)) {
        // Keep a local draft so the seller can retry until upload succeeds.
        await saveImage(row.id, requestedUri);
      }

      if (mountedRef.current) {
        Alert.alert(
          "Product saved",
          "Image synchronization could not be confirmed. Reopen the product and try again. " +
            (error instanceof Error ? error.message : ""),
        );
      }

      return row;
    }
  };

  const clearCheckout = async () => {
    pendingSaleRef.current = null;

    try {
      await AsyncStorage.removeItem(checkoutKey);
    } catch {
      // A committed sale ID can be reconciled on the next launch.
      console.warn("Unable to remove the pending checkout record.");
    }
  };

  const readPendingCheckout = (
    raw: string | null,
    shopId: string,
  ): CloudCheckoutRequest | null => {
    if (!raw) return null;

    const parsed = JSON.parse(raw) as CloudCheckoutRequest;

    if (
      !parsed ||
      parsed.shopId !== shopId ||
      typeof parsed.saleId !== "string" ||
      !Number.isFinite(parsed.cashReceived) ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0 ||
      parsed.items.some((item) =>
        !item ||
        typeof item.product_id !== "string" ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.expected_selling_price) ||
        item.expected_selling_price <= 0
      )
    ) {
      throw new Error("The pending checkout record needs recovery.");
    }

    return parsed;
  };

  const publishSale = (sale: Sale) => {
    const current = dataRef.current;
    const existing = current.sales.some((item) => item.id === sale.id);
    const quantities = new Map(sale.items.map((item) => [item.productId, item.quantity]));

    publish({
      products: existing
        ? current.products
        : current.products.map((product) => ({
            ...product,
            stock: Math.max(0, product.stock - (quantities.get(product.id) ?? 0)),
          })),
      sales: [sale, ...current.sales.filter((item) => item.id !== sale.id)],
    });
  };

  const settleCheckout = async (request: CloudCheckoutRequest): Promise<Sale> => {
    const sale = await completeCloudSale(request);

    // The database has confirmed the sale. Do not create a new sale ID
    // merely because refreshing the inventory after the commit fails.
    publishSale(sale);
    await clearCheckout();

    try {
      const products = await mapProducts(await getCloudProducts(request.shopId));
      publish({ ...dataRef.current, products });

      if (mountedRef.current) {
        readyRef.current = true;
        setStorageError(null);
      }
    } catch {
      if (mountedRef.current) {
        readyRef.current = false;
        setStorageError("Sale saved. Try again to refresh the inventory.");
      }
    }

    return sale;
  };

  const recoverCheckout = async (request: CloudCheckoutRequest) => {
    if (!mountedRef.current || processingRef.current) return;

    processingRef.current = true;
    setLoading(true);

    try {
      await settleCheckout(request);
    } catch (error) {
      if (isDefinitiveCheckoutFailure(error)) {
        await clearCheckout();

        if (mountedRef.current) {
          readyRef.current = true;
          setStorageError(null);
          Alert.alert(
            "Checkout not completed",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      } else if (mountedRef.current) {
        readyRef.current = false;
        setStorageError("Checkout could not be verified. Try again to retry it.");
      }
    } finally {
      processingRef.current = false;

      if (mountedRef.current) setLoading(false);
    }
  };

  const {
    data: snapshot,
    error: snapshotError,
    isFetching,
    refetch,
  } = useBusinessSnapshot(userId);

  // Fetch the shop again. A pending checkout is offered for recovery afterwards.
  const reload = () => {
    if (loading || isFetching || processingRef.current) return;

    readyRef.current = false;
    setLoading(true);
    setStorageError(null);
    void refetch();
  };

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      readyRef.current = false;
    };
  }, []);

  // Prepare each finished fetch for the screens.
  useEffect(() => {
    if (isFetching) return;

    if (snapshotError || !snapshot) {
      setStorageError(
        snapshotError?.message ?? "Unable to load cloud business data.",
      );
      setLoading(false);
      return;
    }

    let active = true;
    readyRef.current = false;

    const load = async () => {
      try {
        const { shopId, products: cloudProducts, sales } = snapshot;

        const [rawImages, rawCheckout] = await Promise.all([
          AsyncStorage.getItem(imageKey),
          AsyncStorage.getItem(checkoutKey),
        ]);

        if (!active) return;

        const parsedImages: unknown = rawImages ? JSON.parse(rawImages) : {};

        if (parsedImages && typeof parsedImages === "object" && !Array.isArray(parsedImages)) {
          imageRef.current = Object.fromEntries(
            Object.entries(parsedImages).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string",
            ),
          );
        }

        shopRef.current = shopId;
        const products = await mapProducts(cloudProducts);
        if (!active) return;
        publish({ products, sales });

        const pending = readPendingCheckout(rawCheckout, shopId);
        pendingSaleRef.current = pending;

        if (pending && sales.some((sale) => sale.id === pending.saleId)) {
          await clearCheckout();
        } else if (pending) {
          // Never silently issue a second checkout after an ambiguous failure.
          // Ask the seller before retrying the original, stable request.
          setStorageError("An unfinished checkout needs verification.");
          Alert.alert(
            "Unfinished checkout",
            "Retry the original checkout using its existing transaction ID? This prevents a duplicate sale.",
            [
              { text: "Later", style: "cancel" },
              { text: "Retry checkout", onPress: () => void recoverCheckout(pending) },
            ],
            { cancelable: false },
          );
          return;
        }

        if (active) {
          readyRef.current = true;
          setStorageError(null);
        }
      } catch (error) {
        if (!active) return;

        setStorageError(
          error instanceof Error ? error.message : "Unable to load cloud business data.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      readyRef.current = false;
    };
  }, [isFetching, snapshot, snapshotError, imageKey, checkoutKey]);

  // Recover missing thumbnails promptly, switch to available cached photos,
  // and renew authorized private URLs before they expire.
  useEffect(() => {
    let active = true;

    const refreshImages = async () => {
      if (!active || !mountedRef.current || !readyRef.current ||
          processingRef.current || refreshingImagesRef.current ||
          AppState.currentState === "background" ||
          AppState.currentState === "inactive") return;

      refreshingImagesRef.current = true;

      try {
        const snapshot = dataRef.current.products.map((product) => ({
          id: product.id,
          path: imagePathRef.current[product.id],
        }));

        for (let i = 0; i < snapshot.length; i += 10) {
          const batch = snapshot.slice(i, i + 10);
          const refreshed = await Promise.all(batch.map(async ({ id, path }) => {
            if (!path) return null;
            try {
              return { id, path, uri: await signedImage(path) };
            } catch {
              return null;
            }
          }));

          if (!active || !mountedRef.current) return;

          const updates = new Map<string, string>();
          for (const image of refreshed) {
            if (image && image.path === imagePathRef.current[image.id]) {
              updates.set(image.id, image.uri);
            }
          }

          if (updates.size) {
            let changed = false;
            const products = dataRef.current.products.map((product) => {
              const uri = updates.get(product.id);
              if (!uri || uri === product.imageUri) return product;
              changed = true;
              return { ...product, imageUri: uri };
            });

            // Do not churn inventory state when no image has changed.
            if (changed) publish({ ...dataRef.current, products });
          }
        }
      } finally {
        refreshingImagesRef.current = false;
      }
    };

    const interval = setInterval(() => void refreshImages(), 15 * 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshImages();
    });

    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [userId]);

  const addProduct = async (input: NewProductInput): Promise<Product> => {
    const shopId = requireShop();
    processingRef.current = true;

    try {
      const validated = validateProduct(input);
      checkDuplicateName(dataRef.current.products, validated.name);

      const key = JSON.stringify(validated);
      const id = pendingAddRef.current?.key === key
        ? pendingAddRef.current.id
        : Crypto.randomUUID();

      pendingAddRef.current = { key, id };

      let row: CloudProduct;

      try {
        row = await createCloudProduct(shopId, id, validated);
      } catch (error) {
        // A lost response may follow a committed INSERT. Reconcile by ID.
        const existing = (await getCloudProducts(shopId)).find((item) => item.id === id);
        if (!existing) throw error;
        row = existing;
      }

      pendingAddRef.current = null;
      if (validated.imageUri !== null) {
        row = await applyCloudImage(row, validated.imageUri, row.image_path);
      }

      const product = await toProduct(row);

      publish({
        ...dataRef.current,
        products: [
          ...dataRef.current.products.filter((item) => item.id !== product.id),
          product,
        ],
      });

      return product;
    } finally {
      processingRef.current = false;
    }
  };

  const updateProduct = async (
    productId: string,
    input: UpdateProductInput,
  ): Promise<Product> => {
    const shopId = requireShop();
    processingRef.current = true;

    try {
      const existing = dataRef.current.products.find((product) => product.id === productId);
      if (!existing) throw new Error("The selected product no longer exists.");

      const validated = validateProduct(input);
      checkDuplicateName(dataRef.current.products, validated.name, productId);

      const adjustment = validated.stock === existing.stock
        ? undefined
        : { expectedStock: existing.stock, newStock: validated.stock };

      const expectedPath = imagePathRef.current[productId] ?? null;
      let row = await updateCloudProduct(shopId, productId, validated, adjustment);

      // Signed URLs may be renewed while the form is open. Treat a remote URL
      // as the same image; only a managed local photo or explicit removal changes it.
      const selectedNewImage =
        isManagedProductImage(validated.imageUri) &&
        (validated.imageUri !== existing.imageUri || row.image_path === null);
      const removedImage =
        validated.imageUri === null && existing.imageUri !== null;

      if (selectedNewImage || removedImage) {
        row = await applyCloudImage(row, validated.imageUri, expectedPath);
      }

      const product = await toProduct(row);

      publish({
        ...dataRef.current,
        products: dataRef.current.products.map((item) =>
          item.id === productId ? product : item,
        ),
      });

      return product;
    } finally {
      processingRef.current = false;
    }
  };

  const restockProduct = async (productId: string, quantity: number): Promise<Product> => {
    const shopId = requireShop();
    processingRef.current = true;

    try {
      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        throw new Error("Restock quantity must be a positive whole number.");
      }

      const key = JSON.stringify([productId, quantity]);
      const movementId = pendingRestockRef.current?.key === key
        ? pendingRestockRef.current.id
        : Crypto.randomUUID();

      pendingRestockRef.current = { key, id: movementId };

      const row = await restockCloudProduct(shopId, productId, movementId, quantity);
      pendingRestockRef.current = null;

      const product = await toProduct(row);

      publish({
        ...dataRef.current,
        products: dataRef.current.products.map((item) =>
          item.id === productId ? product : item,
        ),
      });

      return product;
    } finally {
      processingRef.current = false;
    }
  };

  const deleteProduct = async (productId: string): Promise<void> => {
    const shopId = requireShop();
    processingRef.current = true;

    try {
      await archiveCloudProduct(shopId, productId);
      const path = imagePathRef.current[productId];
      if (path) signedImagesRef.current.delete(path);
      delete imagePathRef.current[productId];

      publish({
        ...dataRef.current,
        products: dataRef.current.products.filter((item) => item.id !== productId),
      });
    } finally {
      processingRef.current = false;
    }
  };

  const completeSale = async (cart: CartQuantities, cashReceived: number): Promise<Sale> => {
    const shopId = requireShop();
    processingRef.current = true;

    try {
      const entries = Object.entries(cart).sort(([a], [b]) => a.localeCompare(b));
      const cents = Math.round(cashReceived * 100);
      if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("Invalid cash amount.");
      const cash = cents / 100;

      let request = pendingSaleRef.current;

      if (request) {
        const pendingEntries = request.items
          .map((item) => [item.product_id, item.quantity] as const)
          .sort(([a], [b]) => a.localeCompare(b));

        if (
          request.shopId !== shopId ||
          request.cashReceived !== cash ||
          JSON.stringify(entries) !== JSON.stringify(pendingEntries)
        ) {
          throw new Error("Retry the original checkout or reopen Sprout to recover it.");
        }
      } else {
        if (entries.length === 0) throw new Error("The cart is empty.");

        const items = entries.map(([productId, quantity]) => {
          const product = dataRef.current.products.find((item) => item.id === productId);

          if (!product || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > product.stock) {
            throw new Error("A cart item is unavailable or has insufficient stock.");
          }

          return {
            product_id: productId,
            quantity,
            expected_selling_price: product.sellingPrice,
          };
        });

        request = { shopId, saleId: Crypto.randomUUID(), items, cashReceived: cash };

        // Persist the stable ID before making the request.
        await AsyncStorage.setItem(checkoutKey, JSON.stringify(request));
        pendingSaleRef.current = request;
      }

      try {
        return await settleCheckout(request);
      } catch (error) {
        if (isDefinitiveCheckoutFailure(error)) {
          await clearCheckout();
          throw error;
        }

        throw new Error("Checkout could not be verified. Retry the same checkout or reopen Sprout.");
      }
    } finally {
      processingRef.current = false;
    }
  };

  return (
    <BusinessContext.Provider value={{
      products: data.products,
      sales: data.sales,
      loading,
      storageError,
      reload,
      addProduct,
      updateProduct,
      restockProduct,
      deleteProduct,
      completeSale,
    }}>
      {children}
    </BusinessContext.Provider>
  );
}
