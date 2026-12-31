import { useMemo, useState } from "react";

import {
    Pressable,
    SectionList,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { CalendarDays, Receipt, Search, SearchX, X } from "lucide-react-native";

import TransactionCard from "@/components/TransactionCard";

import type { Sale } from "@/types/sale";

import {
    searchTransactions,
    sortTransactionsNewestFirst,
} from "@/utils/transactionHistory";

import { groupTransactionsByDate } from "@/utils/reportCalculations";

import { formatCurrency } from "@/utils/formatCurrency";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type TransactionListProps = {
  transactions: Sale[];

  onSelectTransaction: (sale: Sale) => void;
};

type TransactionSection = {
  key: string;

  title: string;

  totalSales: number;

  transactionCount: number;

  data: Sale[];
};

export default function TransactionList({
  transactions,
  onSelectTransaction,
}: TransactionListProps) {
  const [query, setQuery] = useState("");

  const hasSearch = query.trim().length > 0;

  // Search and sort the transactions.

  const filteredTransactions = useMemo(() => {
    const results = searchTransactions(transactions, query);

    return sortTransactionsNewestFirst(results);
  }, [transactions, query]);

  // Group the filtered transactions by date.

  const sections = useMemo<TransactionSection[]>(() => {
    const groups = groupTransactionsByDate(filteredTransactions);

    return groups.map((group) => ({
      key: group.id,

      title: group.label,

      totalSales: group.totalSales,

      transactionCount: group.transactionCount,

      data: group.transactions,
    }));
  }, [filteredTransactions]);

  const resultCount = filteredTransactions.length;

  const transactionLabel = resultCount === 1 ? "transaction" : "transactions";

  return (
    <View style={styles.container}>
      {/* Search input */}

      <View style={styles.searchContainer}>
        <Search size={20} color={Colors.textMuted} />

        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search transactions..."
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search transactions"
        />

        {query.length > 0 && (
          <Pressable
            onPress={() => setQuery("")}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <X size={18} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Transaction result count */}

      <Text style={styles.resultCount}>
        {resultCount.toLocaleString()} {transactionLabel}
        {hasSearch ? " found" : ""}
      </Text>

      {/* Grouped transaction list */}

      <SectionList<Sale, TransactionSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,

          sections.length === 0 && styles.emptyListContent,
        ]}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <View style={styles.sectionInfo}>
              <View style={styles.dateRow}>
                <CalendarDays size={16} color={Colors.primary} />

                <Text style={styles.sectionTitle}>{section.title}</Text>
              </View>

              <Text style={styles.sectionSubtitle}>
                {section.transactionCount.toLocaleString()}{" "}
                {section.transactionCount === 1
                  ? "transaction"
                  : "transactions"}
              </Text>
            </View>

            <View style={styles.sectionAmount}>
              <Text style={styles.sectionAmountLabel}>
                {hasSearch ? "Matching sales" : "Total sales"}
              </Text>

              <Text style={styles.sectionTotal}>
                {formatCurrency(section.totalSales)}
              </Text>
            </View>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.itemContainer}>
            <TransactionCard sale={item} onPress={onSelectTransaction} />
          </View>
        )}
        renderSectionFooter={() => <View style={styles.sectionFooter} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              {hasSearch ? (
                <SearchX size={32} color={Colors.primary} />
              ) : (
                <Receipt size={32} color={Colors.primary} />
              )}
            </View>

            <Text style={styles.emptyTitle}>
              {hasSearch ? "No transactions found" : "No transactions yet"}
            </Text>

            <Text style={styles.emptyDescription}>
              {hasSearch
                ? "Try searching using a different product name, transaction reference or amount."
                : "Completed transactions for the selected reporting period will appear here."}
            </Text>

            {hasSearch && (
              <Pressable
                onPress={() => setQuery("")}
                style={styles.resetButton}
                accessibilityRole="button"
                accessibilityLabel="Clear transaction search"
              >
                <Text style={styles.resetButtonText}>Clear search</Text>
              </Pressable>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,

    minHeight: 0,

    width: "100%",

    gap: Spacing.sm,
  },

  searchContainer: {
    flexDirection: "row",

    alignItems: "center",

    minHeight: 52,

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

    minHeight: 48,

    paddingVertical: Spacing.xs,

    fontSize: Typography.size.md,

    color: Colors.darkGreen,
  },

  clearButton: {
    width: 44,

    height: 44,

    alignItems: "center",

    justifyContent: "center",
  },

  resultCount: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingBottom: Spacing.xl,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  sectionHeader: {
    flexDirection: "row",

    flexWrap: "wrap",

    alignItems: "center",

    justifyContent: "space-between",

    paddingTop: Spacing.sm,

    paddingBottom: Spacing.sm,

    gap: Spacing.sm,
  },

  sectionInfo: {
    flexGrow: 1,

    flexShrink: 1,

    flexBasis: 120,

    gap: Spacing.xxs,
  },

  dateRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.xs,
  },

  sectionTitle: {
    flexShrink: 1,

    fontSize: Typography.size.base,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  sectionSubtitle: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,
  },

  sectionAmount: {
    alignItems: "flex-end",

    flexShrink: 1,

    gap: Spacing.xxs,
  },

  sectionAmountLabel: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,
  },

  sectionTotal: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.bold,

    color: Colors.primary,

    fontVariant: ["tabular-nums"],
  },

  itemContainer: {
    marginBottom: Spacing.sm,
  },

  sectionFooter: {
    height: Spacing.xs,
  },

  emptyContainer: {
    flex: 1,

    alignItems: "center",

    justifyContent: "center",

    padding: Spacing.xl,

    gap: Spacing.sm,
  },

  emptyIcon: {
    width: 72,

    height: 72,

    borderRadius: Radius.xl,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,

    textAlign: "center",
  },

  emptyDescription: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    textAlign: "center",

    lineHeight: Typography.lineHeight.tight,
  },

  resetButton: {
    minHeight: 44,

    paddingHorizontal: Spacing.lg,

    paddingVertical: Spacing.xs,

    borderWidth: 1,

    borderColor: Colors.primary,

    borderRadius: Radius.md,

    alignItems: "center",

    justifyContent: "center",
  },

  resetButtonText: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.primary,
  },
});
