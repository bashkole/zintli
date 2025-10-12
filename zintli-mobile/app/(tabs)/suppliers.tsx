import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import COLORS from '../../src/constants/colors';
import backendService from '../../src/services/backend-api';

export default function SuppliersScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const suppliersData = await backendService.getSuppliers();
      console.log('📦 Loaded suppliers:', suppliersData.length);
      setSuppliers(suppliersData);
    } catch (error) {
      console.error('Failed to load suppliers:', error);
      setSuppliers([]);
    }
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSuppliers();
    setRefreshing(false);
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleEmail = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Suppliers</Text>
        <Pressable 
          style={styles.addButton}
          onPress={() => router.push('/create-supplier')}
        >
          <Ionicons name="add" size={24} color={COLORS.background} />
        </Pressable>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {suppliers.map((supplier) => (
          <View key={supplier.id} style={styles.supplierCard}>
            <View style={styles.supplierHeader}>
              <View style={styles.supplierIcon}>
                <Ionicons name="business" size={28} color={COLORS.primary} />
              </View>
              <View style={styles.supplierInfo}>
                <Text style={styles.supplierName}>{supplier.name}</Text>
                <View style={styles.contactRow}>
                  <Ionicons name="call" size={14} color={COLORS.textMuted} />
                  <Text style={styles.contactText}>{supplier.phone}</Text>
                </View>
                <View style={styles.contactRow}>
                  <Ionicons name="mail" size={14} color={COLORS.textMuted} />
                  <Text style={styles.contactText}>{supplier.email}</Text>
                </View>
                {supplier.first_account_barcode && (
                  <View style={styles.barcodeRow}>
                    <Ionicons name="barcode" size={14} color={COLORS.accent} />
                    <Text style={styles.barcodeText}>{supplier.first_account_barcode}</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.supplierStats}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{supplier.accounts}</Text>
                <Text style={styles.statLabel}>Accounts</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{supplier.products}</Text>
                <Text style={styles.statLabel}>Products</Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              <Pressable 
                style={[styles.actionButton, styles.callButton]}
                onPress={() => handleCall(supplier.phone)}
              >
                <Ionicons name="call" size={16} color={COLORS.background} />
                <Text style={styles.actionButtonText}>Call</Text>
              </Pressable>
              
              <Pressable 
                style={[styles.actionButton, styles.emailButton]}
                onPress={() => handleEmail(supplier.email)}
              >
                <Ionicons name="mail" size={16} color={COLORS.background} />
                <Text style={styles.actionButtonText}>Email</Text>
              </Pressable>
              
              <Pressable 
                style={[styles.actionButton, styles.manageButton]}
                onPress={() => router.push({
                  pathname: '/supplier-detail',
                  params: { id: supplier.id, name: supplier.name }
                })}
              >
                <Ionicons name="settings" size={16} color={COLORS.primary} />
                <Text style={[styles.actionButtonText, { color: COLORS.primary }]}>Manage</Text>
              </Pressable>
            </View>
          </View>
        ))}

        <Text style={styles.pullHint}>Pull down to refresh</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: COLORS.backgroundLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  supplierCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  supplierHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  supplierIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supplierInfo: {
    flex: 1,
    gap: 4,
  },
  supplierName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.foreground,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  barcodeText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: COLORS.accent,
    fontWeight: '600',
  },
  supplierStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  callButton: {
    backgroundColor: COLORS.primary,
  },
  emailButton: {
    backgroundColor: COLORS.accent,
  },
  manageButton: {
    backgroundColor: COLORS.primary + '20',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.background,
  },
  pullHint: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    paddingVertical: 20,
  },
});

