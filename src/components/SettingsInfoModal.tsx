import { useState } from "react";

import {
    Modal,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import {
    Bell,
    ChartNoAxesColumn,
    ChevronDown,
    ChevronUp,
    CircleHelp,
    Database,
    FileSpreadsheet,
    Info,
    LockKeyhole,
    Package,
    Receipt,
    ShieldCheck,
    ShoppingCart,
    Smartphone,
    Sprout,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";
import Logo from "@/components/Logo";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import { APP_INFORMATION } from "@/types/settings";

// ========================================
// TYPES
// ========================================

export type SettingsInfoType = "privacy" | "help" | "about";

type SettingsInfoModalProps = {
  visible: boolean;
  type: SettingsInfoType;
  onClose: () => void;
};

const sectionInformation = {
  privacy: {
    title: "Privacy and security",
    subtitle: "Understand how your information is handled.",
  },

  help: {
    title: "Help and support",
    subtitle: "Find answers to common questions.",
  },

  about: {
    title: "About Sprout",
    subtitle: "Learn more about the application.",
  },
};

// ========================================
// PRIVACY AND SECURITY DATA
// ========================================

const privacyItems = [
  {
    icon: Database,
    title: "Local data storage",
    description:
      "Your products, sales, profile information and preferences are currently stored locally on your device.",
  },

  {
    icon: LockKeyhole,
    title: "Account security",
    description:
      "Sprout currently uses demonstration authentication. Secure sign-in and account-specific data protection will be implemented during backend integration.",
  },

  {
    icon: Smartphone,
    title: "Device access",
    description:
      "Keep your device protected with a screen lock. Anyone with access to your unlocked device may be able to access locally stored business records.",
  },

  {
    icon: FileSpreadsheet,
    title: "Data exports",
    description:
      "Exported PDF and CSV reports may contain business information. Only save or share these files with people you trust.",
  },

  {
    icon: Bell,
    title: "Notification preferences",
    description:
      "You can manage low-stock and out-of-stock alerts from Settings. Turn on Phone notifications to also see new alerts on this phone.",
  },
];

// ========================================
// HELP AND SUPPORT DATA
// ========================================

const helpItems = [
  {
    id: "add-product",
    question: "How do I add a product?",
    answer:
      "Open the Products tab and tap Add Product. Enter the product name, category, selling price, unit cost, stock quantity and low-stock threshold. You may also add a product photo. Tap Save to add the product to your inventory.",
  },

  {
    id: "record-sale",
    question: "How do I record a sale?",
    answer:
      "Open the Cashier tab and select the products you want to sell. Review your cart, adjust quantities and proceed to checkout. Enter the cash received and complete the sale. Sprout will automatically deduct the sold quantities from your inventory.",
  },

  {
    id: "restock-product",
    question: "How do I restock a product?",
    answer:
      "Open the Products tab and select the product you want to restock. Choose Restock, enter the additional stock quantity and confirm the update.",
  },

  {
    id: "stock-notifications",
    question: "How do stock notifications work?",
    answer:
      "Sprout generates a low-stock alert when a product has a positive stock quantity at or below its threshold. A separate out-of-stock alert is generated when stock reaches zero. You can manage these alerts in Settings. Turn on Phone notifications there to also see new alerts on your phone while Sprout is running.",
  },

  {
    id: "default-threshold",
    question: "How do I change the low-stock threshold?",
    answer:
      "Open Settings and select Low-stock threshold. Changing the default threshold affects newly created products only. To change the threshold of an existing product, edit that product individually. A threshold of zero disables positive-stock low-stock alerts for that product.",
  },

  {
    id: "export-reports",
    question: "How do I export reports?",
    answer:
      "Open the Reports tab and choose a daily, weekly, monthly or yearly reporting period. Tap Export report, select your preferred format and report sections, then save or share the file.",
  },

  {
    id: "receipts",
    question: "How do I save or share a receipt?",
    answer:
      "After completing a sale, open its receipt and choose Save or Share. You can also access receipts from previous transactions through your sales history. Receipt appearance can be customized in Settings.",
  },

  {
    id: "offline",
    question: "Can I use Sprout offline?",
    answer:
      "The current development version stores business records locally on your device. Product management, sales recording and local reporting can operate without an internet connection. Cloud synchronization is not yet connected.",
  },

  {
    id: "gross-profit",
    question: "How is gross profit calculated?",
    answer:
      "Gross profit is calculated by subtracting the total cost of sold products from total sales revenue. It does not include other business expenses such as rent, transportation or electricity.",
  },

  {
    id: "uninstall",
    question: "What happens if I uninstall Sprout?",
    answer:
      "Uninstalling Sprout or clearing its application data may remove locally stored business records. Export important reports before uninstalling. Exported reports are readable copies of your records, not restorable database backups.",
  },
];

// ========================================
// ABOUT SPROUT DATA
// ========================================

const aboutFeatures = [
  {
    icon: ShoppingCart,
    title: "Point-of-sale system",
    description: "Record sales and calculate change.",
  },

  {
    icon: Package,
    title: "Inventory management",
    description: "Manage products, prices and stock.",
  },

  {
    icon: ChartNoAxesColumn,
    title: "Sales and profit reports",
    description: "Monitor your business performance.",
  },

  {
    icon: Bell,
    title: "Stock notifications",
    description: "Stay informed about inventory levels.",
  },

  {
    icon: Receipt,
    title: "Digital receipts",
    description: "Generate, save and share receipts.",
  },

  {
    icon: FileSpreadsheet,
    title: "Report exports",
    description: "Export reports in PDF and CSV formats.",
  },
];

// ========================================
// PRIVACY CONTENT
// ========================================

function PrivacyContent() {
  return (
    <>
      <View style={styles.intro}>
        <View style={styles.heroIcon}>
          <ShieldCheck size={38} color={Colors.primary} />
        </View>

        <Text style={styles.introTitle}>Your business information</Text>

        <Text style={styles.introDescription}>
          Learn how Sprout handles your records and what you can do to protect
          them.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data and privacy</Text>

        {privacyItems.map((item) => {
          const Icon = item.icon;

          return (
            <View key={item.title} style={styles.infoCard}>
              <View style={styles.cardIcon}>
                <Icon size={22} color={Colors.primary} />
              </View>

              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.title}</Text>

                <Text style={styles.cardDescription}>{item.description}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.notice}>
        <Info size={22} color={Colors.warning} />

        <View style={styles.cardContent}>
          <Text style={styles.noticeTitle}>Current development version</Text>

          <Text style={styles.noticeDescription}>
            Cloud synchronization, secure authentication and account-specific
            storage are not yet connected. Avoid storing sensitive information
            in this demonstration version.
          </Text>
        </View>
      </View>
    </>
  );
}

// ========================================
// HELP CONTENT
// ========================================

function HelpContent() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleToggleQuestion = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    <>
      <View style={styles.intro}>
        <View style={styles.heroIcon}>
          <CircleHelp size={38} color={Colors.primary} />
        </View>

        <Text style={styles.introTitle}>How can we help?</Text>

        <Text style={styles.introDescription}>
          Learn how to manage your products, record sales and make the most of
          Sprout.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Frequently asked questions</Text>

        <Text style={styles.sectionDescription}>
          Select a question to view its answer.
        </Text>

        {helpItems.map((item) => {
          const expanded = expandedId === item.id;

          return (
            <View
              key={item.id}
              style={[styles.faqCard, expanded && styles.faqCardExpanded]}
            >
              <Pressable
                onPress={() => handleToggleQuestion(item.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityLabel={item.question}
                style={({ pressed }) => [
                  styles.faqQuestionRow,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.faqQuestion}>{item.question}</Text>

                {expanded ? (
                  <ChevronUp size={20} color={Colors.primary} />
                ) : (
                  <ChevronDown size={20} color={Colors.primary} />
                )}
              </Pressable>

              {expanded && (
                <View style={styles.faqAnswerContainer}>
                  <View style={styles.faqDivider} />

                  <Text style={styles.faqAnswer}>{item.answer}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.helpNotice}>
        <Info size={22} color={Colors.primary} />

        <View style={styles.cardContent}>
          <Text style={styles.helpNoticeTitle}>Offline help</Text>

          <Text style={styles.cardDescription}>
            This help guide is available without an internet connection. Sprout
            does not currently provide a live customer support service.
          </Text>
        </View>
      </View>
    </>
  );
}

// ========================================
// ABOUT SPROUT CONTENT
// ========================================

function AboutContent() {
  return (
    <>
      <View style={styles.intro}>
        <Logo size="large" showTagline tagline={APP_INFORMATION.tagline} />

        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>
            Version {APP_INFORMATION.version}
          </Text>
        </View>
      </View>

      <View style={styles.aboutCard}>
        <Text style={styles.sectionTitle}>About the application</Text>

        <Text style={styles.cardDescription}>
          {APP_INFORMATION.description}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Core features</Text>

        {aboutFeatures.map((item) => {
          const Icon = item.icon;

          return (
            <View key={item.title} style={styles.infoCard}>
              <View style={styles.cardIcon}>
                <Icon size={22} color={Colors.primary} />
              </View>

              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.title}</Text>

                <Text style={styles.cardDescription}>{item.description}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.aboutFooter}>
        <Sprout size={28} color={Colors.primary} />

        <Text style={styles.aboutFooterTitle}>
          Designed for campus sellers.
        </Text>

        <Text style={styles.aboutFooterText}>{APP_INFORMATION.tagline}</Text>
      </View>
    </>
  );
}

// ========================================
// REUSABLE INFORMATION MODAL
// ========================================

export default function SettingsInfoModal({
  visible,
  type,
  onClose,
}: SettingsInfoModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compactLayout = width < 360 || fontScale > 1.3;

  const information = sectionInformation[type];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      transparent={false}
      statusBarTranslucent={false}
      onRequestClose={onClose}
    >
      {visible && (
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.container}
            edges={["top", "bottom", "left", "right"]}
          >
            <StatusBar barStyle="dark-content" />

            {/* Header */}

            <View style={styles.header}>
              <View
                style={[
                  styles.headerContent,
                  compactLayout && styles.compactPadding,
                ]}
              >
                <View style={styles.headerText}>
                  <Text style={styles.title} accessibilityRole="header">
                    {information.title}
                  </Text>

                  <Text style={styles.subtitle}>{information.subtitle}</Text>
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close information"
                  style={({ pressed }) => [
                    styles.closeButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <X size={24} color={Colors.darkGreen} />
                </Pressable>
              </View>
            </View>

            {/* Scrollable content */}

            <ScrollView
              key={type}
              style={styles.scrollView}
              contentContainerStyle={[
                styles.scrollContent,
                compactLayout && styles.compactPadding,
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.content}>
                {type === "privacy" ? (
                  <PrivacyContent />
                ) : type === "help" ? (
                  <HelpContent />
                ) : (
                  <AboutContent />
                )}

                <Button title="Done" onPress={onClose} />
              </View>
            </ScrollView>
          </SafeAreaView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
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
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
  },

  pressed: {
    opacity: 0.7,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },

  compactPadding: {
    paddingHorizontal: Spacing.md,
  },

  content: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: Spacing.xl,
  },

  intro: {
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },

  heroIcon: {
    width: 84,
    height: 84,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },

  introTitle: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  introDescription: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },

  section: {
    gap: Spacing.sm,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    marginBottom: Spacing.xxs,
  },

  sectionDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  cardContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  cardTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  cardDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 21,
  },

  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  noticeTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.warning,
  },

  noticeDescription: {
    fontSize: Typography.size.sm,
    color: Colors.warning,
    lineHeight: 21,
  },

  faqCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    overflow: "hidden",
  },

  faqCardExpanded: {
    borderColor: Colors.primary,
  },

  faqQuestionRow: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  faqQuestion: {
    flex: 1,
    minWidth: 0,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    lineHeight: 22,
  },

  faqAnswerContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },

  faqDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  faqAnswer: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: 23,
  },

  helpNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  helpNoticeTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  versionBadge: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    alignSelf: "center",
  },

  versionText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
    textAlign: "center",
  },

  aboutCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  aboutFooter: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
    gap: Spacing.xs,
  },

  aboutFooterTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  aboutFooterText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
