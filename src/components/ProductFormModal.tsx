import { useState } from "react";

import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import ProductForm from "@/components/ProductForm";

import { Colors } from "@/constants/colors";
import { Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import type { NewProductInput } from "@/context/BusinessContext";

import type { ProductFormValues } from "@/utils/productValidation";

type ProductFormModalProps = {
  visible: boolean;

  mode?: "add" | "edit";

  initialValues?: ProductFormValues;

  onClose: () => void;

  onSubmit: (product: NewProductInput) => Promise<void>;
};

export default function ProductFormModal({
  visible,
  mode = "add",
  initialValues,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const isEditing = mode === "edit";

  // Save the product before closing.

  const handleSubmit = async (product: NewProductInput): Promise<void> => {
    setSubmitting(true);

    try {
      await onSubmit(product);

      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  // Handle the Android hardware back button.

  const handleRequestClose = () => {
    if (submitting) return;

    Alert.alert(
      "Close product form",
      "Please use the Cancel button at the bottom of the form to safely discard your changes.",
      [
        {
          text: "Continue editing",
          style: "cancel",
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleRequestClose}
      transparent={false}
      statusBarTranslucent={false}
    >
      {visible && (
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.container}
            edges={["top", "bottom", "left", "right"]}
          >
            <StatusBar barStyle="dark-content" />

            <KeyboardAvoidingView
              style={styles.keyboardContainer}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              {/* Fixed Modal Header */}

              <View style={styles.header}>
                <View style={styles.headerContent}>
                  <Text style={styles.title} accessibilityRole="header">
                    {isEditing ? "Edit product" : "Add product"}
                  </Text>

                  <Text style={styles.subtitle}>
                    {isEditing
                      ? "Update your product information."
                      : "Add something new to your shop."}
                  </Text>
                </View>
              </View>

              {/* Scrollable Product Form */}

              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
              >
                <View style={styles.formContainer}>
                  <ProductForm
                    mode={mode}
                    initialValues={initialValues}
                    onSubmit={handleSubmit}
                    onCancel={onClose}
                  />
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  header: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  headerContent: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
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
    lineHeight: 20,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },

  formContainer: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
});
