import { useEffect, useRef, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Camera, Info, Lock, Mail, Trash2, User, X } from "lucide-react-native";

import Button from "@/components/Button";

import Input from "@/components/Input";

import ProfileAvatar from "@/components/ProfileAvatar";

import { Colors } from "@/constants/colors";

import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

import type { ProfileUpdate, SellerProfile } from "@/types/settings";

import {
    PROFILE_LIMITS,
    type ProfileFormErrors,
    type ProfileFormValues,
    hasProfileChanges,
    hasProfileFormErrors,
    toProfileFormValues,
    toProfileUpdate,
    validateProfileForm,
} from "@/utils/settingsValidation";

import { showPermissionAlert } from "@/utils/permissionAlert";

import {
    cleanupPreviousProfileImage,
    discardProfileImage,
    pickProfileImage,
    takeProfilePhoto,
} from "@/services/profileImageService";

// Modal properties.

type EditProfileModalProps = {
  visible: boolean;

  profile: SellerProfile;

  onClose: () => void;

  onSubmit: (updates: ProfileUpdate) => Promise<void>;
};

// Edit Profile modal.

export default function EditProfileModal({
  visible,
  profile,
  onClose,
  onSubmit,
}: EditProfileModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Form state.

  const [values, setValues] = useState<ProfileFormValues>(() =>
    toProfileFormValues(profile),
  );

  const [errors, setErrors] = useState<ProfileFormErrors>({});

  const [saving, setSaving] = useState(false);

  const [pickingImage, setPickingImage] = useState(false);

  const [closing, setClosing] = useState(false);

  const [imageFailed, setImageFailed] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  // Preserve the original profile while
  // the user is editing.

  const originalProfileRef = useRef(profile);

  const wasVisibleRef = useRef(false);

  const busyRef = useRef(false);

  // Reset the form when the modal opens.

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      originalProfileRef.current = profile;

      setValues(toProfileFormValues(profile));

      setErrors({});

      setSubmitError(null);

      setImageFailed(false);

      setSaving(false);

      setPickingImage(false);

      setClosing(false);

      busyRef.current = false;
    }

    wasVisibleRef.current = visible;
  }, [visible, profile]);

  const busy = saving || pickingImage || closing;

  const changed = hasProfileChanges(values, originalProfileRef.current);

  // Update the seller's name.

  const handleNameChange = (name: string) => {
    setValues((current) => ({
      ...current,

      name,
    }));

    setErrors((current) => ({
      ...current,

      name: undefined,
    }));

    setSubmitError(null);
  };

  // Take or choose a new profile photo.

  const handlePickImage = async (getImage: () => Promise<string | null>) => {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;

    setPickingImage(true);

    setSubmitError(null);

    try {
      const selectedUri = await getImage();

      // Keep the current photo if the
      // seller cancelled.

      if (!selectedUri) {
        return;
      }

      const previousDraft = values.avatarUri;

      const savedUri = originalProfileRef.current.avatarUri;

      setValues((current) => ({
        ...current,

        avatarUri: selectedUri,
      }));

      setImageFailed(false);

      setErrors((current) => ({
        ...current,

        avatarUri: undefined,
      }));

      // Remove the previous unsaved image.

      await discardProfileImage(previousDraft, savedUri).catch((error) => {
        console.warn("Unable to clean up draft photo:", error);
      });
    } catch (error) {
      showPermissionAlert("Unable to select photo", error);
    } finally {
      busyRef.current = false;

      setPickingImage(false);
    }
  };

  // Remove the current draft photo.

  const handleRemoveImage = async () => {
    if (busyRef.current || !values.avatarUri) {
      return;
    }

    busyRef.current = true;

    setPickingImage(true);

    const previousDraft = values.avatarUri;

    try {
      setValues((current) => ({
        ...current,

        avatarUri: null,
      }));

      setImageFailed(false);

      setSubmitError(null);

      setErrors((current) => ({
        ...current,

        avatarUri: undefined,
      }));

      // Never delete the saved profile
      // photo until changes are saved.

      await discardProfileImage(
        previousDraft,
        originalProfileRef.current.avatarUri,
      ).catch((error) => {
        console.warn("Unable to clean up draft photo:", error);
      });
    } finally {
      busyRef.current = false;

      setPickingImage(false);
    }
  };

  // Discard unsaved changes and close.

  const discardAndClose = async () => {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;

    setClosing(true);

    try {
      await discardProfileImage(
        values.avatarUri,
        originalProfileRef.current.avatarUri,
      ).catch((error) => {
        console.warn("Unable to discard draft photo:", error);
      });

      onClose();
    } finally {
      busyRef.current = false;

      setClosing(false);
    }
  };

  // Confirm before closing an edited form.

  const handleRequestClose = () => {
    if (busyRef.current) {
      return;
    }

    if (!changed) {
      void discardAndClose();

      return;
    }

    Alert.alert(
      "Discard changes?",
      "Your unsaved profile changes will be lost.",
      [
        {
          text: "Keep editing",

          style: "cancel",
        },

        {
          text: "Discard",

          style: "destructive",

          onPress: () => {
            void discardAndClose();
          },
        },
      ],
    );
  };

  // Validate and save profile changes.

  const handleSave = async () => {
    if (busyRef.current || !changed) {
      return;
    }

    const validationErrors = validateProfileForm(values);

    setErrors(validationErrors);

    setSubmitError(null);

    if (hasProfileFormErrors(validationErrors)) {
      return;
    }

    if (values.avatarUri && imageFailed) {
      setErrors((current) => ({
        ...current,

        avatarUri: "Please replace or remove the unavailable photo.",
      }));

      return;
    }

    busyRef.current = true;

    setSaving(true);

    const previousUri = originalProfileRef.current.avatarUri;

    try {
      const updates = toProfileUpdate(values);

      // Persist the updated profile first.

      await onSubmit(updates);

      // Only remove the previous photo
      // after the profile is saved.

      await cleanupPreviousProfileImage(
        previousUri,
        updates.avatarUri ?? null,
      ).catch((error) => {
        console.warn("Unable to clean up previous photo:", error);
      });

      originalProfileRef.current = {
        ...originalProfileRef.current,
        ...updates,
      };

      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save your profile. Please try again.",
      );
    } finally {
      busyRef.current = false;

      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleRequestClose}
      statusBarTranslucent={false}
    >
      <SafeAreaView
        style={styles.safeArea}
        edges={["top", "bottom", "left", "right"]}
      >
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,

              {
                paddingHorizontal: compact ? Spacing.md : Spacing.screenPadding,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {/* Modal heading */}

              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text accessibilityRole="header" style={styles.title}>
                    Edit profile
                  </Text>

                  <Text style={styles.subtitle}>
                    Personalize your seller profile.
                  </Text>
                </View>

                <Pressable
                  onPress={handleRequestClose}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Close edit profile"
                  style={({ pressed }) => [
                    styles.closeButton,

                    pressed && styles.pressed,

                    busy && styles.disabled,
                  ]}
                >
                  <X size={22} color={Colors.textSecondary} />
                </Pressable>
              </View>

              {/* Profile photo */}

              <View style={styles.avatarSection}>
                <Pressable
                  onPress={() => {
                    void handlePickImage(pickProfileImage);
                  }}
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Change profile photo"
                  style={styles.avatarContainer}
                >
                  {values.avatarUri && !imageFailed ? (
                    <Image
                      source={{
                        uri: values.avatarUri,
                      }}
                      style={styles.avatarImage}
                      onError={() => {
                        setImageFailed(true);
                      }}
                      accessibilityLabel="Selected profile photo"
                    />
                  ) : (
                    <ProfileAvatar
                      name={values.name.trim() || "Seller"}
                      size={96}
                    />
                  )}

                  <View style={styles.cameraBadge}>
                    {pickingImage ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <Camera size={17} color={Colors.white} />
                    )}
                  </View>
                </Pressable>

                <View style={styles.photoActions}>
                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      void handlePickImage(takeProfilePhoto);
                    }}
                    accessibilityRole="button"
                    style={[styles.photoAction, busy && styles.disabled]}
                  >
                    <Text style={styles.changePhoto}>Take photo</Text>
                  </Pressable>

                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      void handlePickImage(pickProfileImage);
                    }}
                    accessibilityRole="button"
                    style={[styles.photoAction, busy && styles.disabled]}
                  >
                    <Text style={styles.changePhoto}>Choose photo</Text>
                  </Pressable>
                </View>

                <Text style={styles.photoHint}>Optional profile photo</Text>

                {values.avatarUri ? (
                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      void handleRemoveImage();
                    }}
                    accessibilityRole="button"
                    style={styles.removePhotoButton}
                  >
                    <Trash2 size={15} color={Colors.error} />

                    <Text style={styles.removePhoto}>Remove photo</Text>
                  </Pressable>
                ) : null}

                {errors.avatarUri ? (
                  <Text style={styles.fieldError}>{errors.avatarUri}</Text>
                ) : null}

                {imageFailed ? (
                  <Text style={styles.fieldError}>
                    This photo is unavailable. Please replace or remove it.
                  </Text>
                ) : null}
              </View>

              {/* Seller name */}

              <View style={styles.form}>
                <View style={styles.field}>
                  <Input
                    label="Full name"
                    placeholder="Enter your name"
                    value={values.name}
                    onChangeText={handleNameChange}
                    error={errors.name}
                    editable={!busy}
                    maxLength={PROFILE_LIMITS.maxNameLength}
                    autoCapitalize="words"
                    autoCorrect={false}
                    icon={<User size={20} color={Colors.textMuted} />}
                  />

                  <Text style={styles.characterCount}>
                    {values.name.length}/{PROFILE_LIMITS.maxNameLength}
                  </Text>
                </View>

                {/* Read-only email */}

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Email address</Text>

                  <View style={styles.emailContainer}>
                    <Mail size={20} color={Colors.textMuted} />

                    <Text style={styles.emailText}>
                      {profile.email || "No email address available"}
                    </Text>

                    <Lock size={16} color={Colors.textMuted} />
                  </View>

                  <Text style={styles.helperText}>
                    Email changes require account verification.
                  </Text>
                </View>
              </View>

              {/* Information message */}

              <View style={styles.infoCard}>
                <Info size={20} color={Colors.primary} />

                <Text style={styles.infoText}>
                  Your profile name and photo will also appear on your Dashboard
                  once profile synchronization is connected.
                </Text>
              </View>

              {/* Save error */}

              {submitError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorTitle}>Unable to save profile</Text>

                  <Text style={styles.errorMessage}>{submitError}</Text>
                </View>
              ) : null}

              {/* Form actions */}

              <View style={styles.actions}>
                <Button
                  title="Save changes"
                  onPress={() => {
                    void handleSave();
                  }}
                  loading={saving}
                  disabled={busy || !changed}
                />

                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={handleRequestClose}
                  disabled={busy}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// Modal styles.

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,

    backgroundColor: Colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,

    paddingTop: Spacing.lg,

    paddingBottom: Spacing.xxl,
  },

  content: {
    width: "100%",

    maxWidth: 480,

    alignSelf: "center",

    gap: Spacing.xl,
  },

  header: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.md,
  },

  headerText: {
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
    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.normal,
  },

  closeButton: {
    width: 44,

    height: 44,

    borderRadius: Radius.full,

    backgroundColor: Colors.surface,

    alignItems: "center",

    justifyContent: "center",
  },

  avatarSection: {
    alignItems: "center",

    gap: Spacing.xs,

    paddingVertical: Spacing.sm,
  },

  avatarContainer: {
    width: 96,

    height: 96,

    marginBottom: Spacing.xs,
  },

  avatarImage: {
    width: 96,

    height: 96,

    borderRadius: Radius.full,

    backgroundColor: Colors.primaryLight,
  },

  cameraBadge: {
    position: "absolute",

    right: 0,

    bottom: 0,

    width: 34,

    height: 34,

    borderRadius: Radius.full,

    borderWidth: 2,

    borderColor: Colors.background,

    backgroundColor: Colors.primary,

    alignItems: "center",

    justifyContent: "center",
  },

  photoActions: {
    flexDirection: "row",

    flexWrap: "wrap",

    justifyContent: "center",
  },

  photoAction: {
    minHeight: 44,

    justifyContent: "center",

    paddingHorizontal: Spacing.md,
  },

  changePhoto: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.primary,
  },

  photoHint: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    textAlign: "center",
  },

  removePhotoButton: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    minHeight: 44,

    gap: Spacing.xs,

    paddingHorizontal: Spacing.sm,
  },

  removePhoto: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.medium,

    color: Colors.error,
  },

  form: {
    gap: Spacing.lg,
  },

  field: {
    gap: Spacing.xs,
  },

  fieldLabel: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.medium,

    color: Colors.darkGreen,
  },

  characterCount: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    textAlign: "right",
  },

  emailContainer: {
    minHeight: 52,

    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.sm,

    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.sm,

    backgroundColor: Colors.surface,

    borderRadius: Radius.md,
  },

  emailText: {
    flex: 1,

    minWidth: 0,

    fontSize: Typography.size.md,

    color: Colors.textSecondary,
  },

  helperText: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  fieldError: {
    fontSize: Typography.size.sm,

    color: Colors.error,

    textAlign: "center",
  },

  infoCard: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.sm,

    padding: Spacing.md,

    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.md,
  },

  infoText: {
    flex: 1,

    fontSize: Typography.size.sm,

    color: Colors.darkGreen,

    lineHeight: Typography.lineHeight.tight,
  },

  errorCard: {
    backgroundColor: Colors.errorLight,

    borderRadius: Radius.md,

    padding: Spacing.md,

    gap: Spacing.xs,
  },

  errorTitle: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,

    color: Colors.error,

    lineHeight: Typography.lineHeight.tight,
  },

  actions: {
    gap: Spacing.sm,
  },

  pressed: {
    opacity: 0.7,
  },

  disabled: {
    opacity: 0.5,
  },
});
