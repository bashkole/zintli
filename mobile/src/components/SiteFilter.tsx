import { View, Text, Pressable, StyleSheet, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import COLORS from '../constants/colors';
import { Site } from '../types';

interface SiteFilterProps {
  sites: Site[];
  selectedSiteId?: string;
  onSiteChange: (siteId?: string) => void;
  style?: any;
}

export function SiteFilter({ sites, selectedSiteId, onSiteChange, style }: SiteFilterProps) {
  const [modalVisible, setModalVisible] = useState(false);
  
  const selectedSite = sites.find(s => s.id === selectedSiteId);
  const displayText = selectedSite ? selectedSite.name : 'All Sites';

  const handleSelect = (siteId?: string) => {
    onSiteChange(siteId);
    setModalVisible(false);
  };

  return (
    <>
      <Pressable
        style={[styles.container, style]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="location-outline" size={20} color={COLORS.textSecondary} />
        <Text style={styles.text}>{displayText}</Text>
        <Ionicons name="chevron-down" size={20} color={COLORS.textMuted} />
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Site</Text>
              <Pressable 
                onPress={() => setModalVisible(false)}
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              >
                <Ionicons name="close" size={24} color={COLORS.foreground} />
              </Pressable>
            </View>

            <ScrollView style={styles.siteList}>
              <Pressable
                style={[
                  styles.siteItem,
                  !selectedSiteId && styles.siteItemActive,
                ]}
                onPress={() => handleSelect(undefined)}
              >
                <Ionicons 
                  name="globe-outline" 
                  size={20} 
                  color={!selectedSiteId ? COLORS.primary : COLORS.textSecondary} 
                />
                <Text style={[
                  styles.siteName,
                  !selectedSiteId && styles.siteNameActive,
                ]}>
                  All Sites
                </Text>
                {!selectedSiteId && (
                  <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                )}
              </Pressable>

              {sites.map((site) => (
                <Pressable
                  key={site.id}
                  style={[
                    styles.siteItem,
                    selectedSiteId === site.id && styles.siteItemActive,
                  ]}
                  onPress={() => handleSelect(site.id)}
                >
                  <Ionicons 
                    name="location" 
                    size={20} 
                    color={selectedSiteId === site.id ? COLORS.primary : COLORS.textSecondary} 
                  />
                  <View style={styles.siteInfo}>
                    <Text style={[
                      styles.siteName,
                      selectedSiteId === site.id && styles.siteNameActive,
                    ]}>
                      {site.name}
                    </Text>
                    {site.address != null && typeof site.address === 'string' && (
                      <Text style={styles.siteAddress}>{site.address}</Text>
                    )}
                  </View>
                  {selectedSiteId === site.id && (
                    <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.foreground,
  },
  siteList: {
    padding: 16,
  },
  siteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: COLORS.backgroundLight,
    gap: 12,
  },
  siteItemActive: {
    backgroundColor: COLORS.primary + '15',
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  siteInfo: {
    flex: 1,
  },
  siteName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.foreground,
  },
  siteNameActive: {
    color: COLORS.primary,
  },
  siteAddress: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});

