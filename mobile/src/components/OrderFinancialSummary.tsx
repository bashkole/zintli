import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';

interface FinancialData {
  net_total?: number;
  gross_total?: number;
  tax_total?: number;
  subtotal?: number;
  tax_rate?: number;
  currency?: string;
}

interface OrderFinancialSummaryProps {
  financialData: FinancialData;
  onCalculate?: () => void;
  showCalculateButton?: boolean;
  isLoading?: boolean;
}

/**
 * OrderFinancialSummary Component
 * Displays financial breakdown with net/gross totals and tax information
 */
export default function OrderFinancialSummary({
  financialData,
  onCalculate,
  showCalculateButton = true,
  isLoading = false,
}: OrderFinancialSummaryProps) {
  const {
    net_total = 0,
    gross_total = 0,
    tax_total = 0,
    subtotal = 0,
    tax_rate = 0,
    currency = '€',
  } = financialData;

  const formatCurrency = (amount: number): string => {
    return `${currency}${amount.toFixed(2)}`;
  };

  const hasCalculatedTotals = net_total > 0 || gross_total > 0;

  const renderFinancialRow = (
    label: string,
    amount: number,
    isTotal: boolean = false,
    isHighlighted: boolean = false
  ) => (
    <View style={[styles.financialRow, isTotal && styles.totalRow]}>
      <Text style={[
        styles.financialLabel,
        isHighlighted && styles.highlightedLabel,
        isTotal && styles.totalLabel
      ]}>
        {label}
      </Text>
      <Text style={[
        styles.financialAmount,
        isHighlighted && styles.highlightedAmount,
        isTotal && styles.totalAmount
      ]}>
        {formatCurrency(amount)}
      </Text>
    </View>
  );

  const renderTaxBreakdown = () => {
    if (tax_rate <= 0) return null;

    return (
      <View style={styles.taxBreakdown}>
        <Text style={styles.taxBreakdownTitle}>Tax Breakdown</Text>
        <View style={styles.taxRow}>
          <Text style={styles.taxLabel}>Subtotal</Text>
          <Text style={styles.taxAmount}>{formatCurrency(subtotal)}</Text>
        </View>
        <View style={styles.taxRow}>
          <Text style={styles.taxLabel}>Tax ({tax_rate}%)</Text>
          <Text style={styles.taxAmount}>{formatCurrency(tax_total)}</Text>
        </View>
        <View style={[styles.taxRow, styles.taxTotalRow]}>
          <Text style={styles.taxTotalLabel}>Total</Text>
          <Text style={styles.taxTotalAmount}>{formatCurrency(gross_total)}</Text>
        </View>
      </View>
    );
  };

  const renderCalculateButton = () => {
    if (!showCalculateButton) return null;

    return (
      <TouchableOpacity
        style={styles.calculateButton}
        onPress={onCalculate}
        disabled={isLoading}
      >
        <Ionicons
          name={isLoading ? 'refresh' : 'calculator-outline'}
          size={20}
          color={COLORS.white}
        />
        <Text style={styles.calculateButtonText}>
          {isLoading ? 'Calculating...' : 'Calculate Totals'}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderNoDataState = () => (
    <View style={styles.noDataContainer}>
      <Ionicons name="calculator-outline" size={32} color={COLORS.gray} />
      <Text style={styles.noDataTitle}>No Financial Data</Text>
      <Text style={styles.noDataText}>
        Calculate totals to see financial breakdown
      </Text>
    </View>
  );

  if (!hasCalculatedTotals) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Financial Summary</Text>
          {renderCalculateButton()}
        </View>
        {renderNoDataState()}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Financial Summary</Text>
        {renderCalculateButton()}
      </View>

      <View style={styles.summaryContainer}>
        {/* Net vs Gross Display */}
        <View style={styles.netGrossContainer}>
          <View style={styles.netGrossRow}>
            <View style={styles.netGrossItem}>
              <Text style={styles.netGrossLabel}>Net Total</Text>
              <Text style={styles.netGrossAmount}>
                {formatCurrency(net_total)}
              </Text>
            </View>
            <View style={styles.netGrossItem}>
              <Text style={styles.netGrossLabel}>Gross Total</Text>
              <Text style={styles.netGrossAmount}>
                {formatCurrency(gross_total)}
              </Text>
            </View>
          </View>
        </View>

        {/* Detailed Breakdown */}
        <View style={styles.breakdownContainer}>
          <Text style={styles.breakdownTitle}>Cost Breakdown</Text>
          
          {renderFinancialRow('Subtotal', subtotal)}
          {renderFinancialRow('Tax', tax_total)}
          {renderFinancialRow('Total', gross_total, true, true)}
        </View>

        {/* Tax Breakdown */}
        {tax_rate > 0 && renderTaxBreakdown()}

        {/* Summary Stats */}
        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Tax Rate</Text>
            <Text style={styles.statValue}>{tax_rate}%</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Tax Amount</Text>
            <Text style={styles.statValue}>{formatCurrency(tax_total)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Net Amount</Text>
            <Text style={styles.statValue}>{formatCurrency(net_total)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  calculateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  calculateButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '500',
  },
  summaryContainer: {
    padding: 16,
  },
  netGrossContainer: {
    backgroundColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  netGrossRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  netGrossItem: {
    alignItems: 'center',
    flex: 1,
  },
  netGrossLabel: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 4,
  },
  netGrossAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  breakdownContainer: {
    marginBottom: 16,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  totalRow: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginTop: 8,
  },
  financialLabel: {
    fontSize: 14,
    color: COLORS.darkGray,
  },
  totalLabel: {
    fontWeight: '600',
    color: COLORS.primary,
  },
  highlightedLabel: {
    fontWeight: '600',
  },
  financialAmount: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.darkGray,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  highlightedAmount: {
    fontWeight: '600',
  },
  taxBreakdown: {
    backgroundColor: COLORS.lightGray,
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
  },
  taxBreakdownTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  taxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  taxTotalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray,
    marginTop: 4,
    paddingTop: 8,
  },
  taxLabel: {
    fontSize: 12,
    color: COLORS.gray,
  },
  taxAmount: {
    fontSize: 12,
    color: COLORS.gray,
  },
  taxTotalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  taxTotalAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.lightGray,
    borderRadius: 6,
    padding: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  noDataContainer: {
    alignItems: 'center',
    padding: 32,
  },
  noDataTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginTop: 12,
  },
  noDataText: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 4,
  },
});
