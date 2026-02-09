import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Image,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';

interface Attachment {
  id: string;
  name: string;
  file: string;
  file_type: string;
  file_size: number;
  created_at: string;
  thumbnail?: string;
}

interface OrderAttachmentListProps {
  orderId: string;
  attachments: Attachment[];
  onAttachmentDelete?: (attachmentId: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

/**
 * OrderAttachmentList Component
 * Displays and manages order attachments with preview, download, and delete functionality
 */
export default function OrderAttachmentList({
  orderId,
  attachments,
  onAttachmentDelete,
  onRefresh,
  isLoading = false,
}: OrderAttachmentListProps) {
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  const isValidUrl = (url: string): boolean => {
    if (!url || typeof url !== 'string') return false;
    // Check if it's a valid absolute URL (http/https) or data URI
    return /^(https?:\/\/|data:)/i.test(url) || url.startsWith('file://');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFileIcon = (fileType: string): string => {
    if (fileType.startsWith('image/')) return 'image-outline';
    if (fileType.includes('pdf')) return 'document-text-outline';
    if (fileType.includes('text/')) return 'document-outline';
    if (fileType.includes('video/')) return 'videocam-outline';
    if (fileType.includes('audio/')) return 'musical-notes-outline';
    return 'document-outline';
  };

  const handleDownload = async (attachment: Attachment) => {
    try {
      const token = await getAuthToken();
      const downloadUrl = `${process.env.EXPO_PUBLIC_API_URL}${attachment.file}`;
      
      // Add authorization header for download
      const response = await fetch(downloadUrl, {
        headers: {
          'Authorization': `Token ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      // For mobile, we'll open the file in the default app
      const supported = await Linking.canOpenURL(downloadUrl);
      if (supported) {
        await Linking.openURL(downloadUrl);
      } else {
        Alert.alert('Error', 'Cannot open this file type');
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Download Failed', 'Could not download the file');
    }
  };

  const handleDelete = async (attachment: Attachment) => {
    Alert.alert(
      'Delete Attachment',
      `Are you sure you want to delete "${attachment.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingIds(prev => new Set([...prev, attachment.id]));
            
            try {
              const token = await getAuthToken();
              const { API_CONFIG, buildUrl } = await import('../config/api');
              const response = await fetch(
                buildUrl(API_CONFIG.BASE_URL, `/api/v1/orders/${orderId}/attachments`),
                {
                  method: 'DELETE',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Token ${token}`,
                  },
                  body: JSON.stringify({
                    attachment_id: attachment.id,
                  }),
                }
              );

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Delete failed');
              }

              onAttachmentDelete?.(attachment.id);
              Alert.alert('Success', 'Attachment deleted successfully');
            } catch (error) {
              console.error('Delete error:', error);
              Alert.alert('Delete Failed', error.message || 'Could not delete attachment');
            } finally {
              setDeletingIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(attachment.id);
                return newSet;
              });
            }
          },
        },
      ]
    );
  };

  const getAuthToken = async (): Promise<string> => {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      const token = await AsyncStorage.default.getItem('token');
      if (!token) throw new Error('No authentication token found');
      return token;
    } catch (error) {
      throw new Error('Authentication required');
    }
  };

  const renderAttachment = ({ item }: { item: Attachment }) => {
    const isDeleting = deletingIds.has(item.id);
    const isImage = item.file_type.startsWith('image/');
    
    // Build thumbnail URL if available
    let thumbnailUrl: string | null = null;
    if (isImage && item.thumbnail) {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL || '';
      thumbnailUrl = item.thumbnail.startsWith('http') 
        ? item.thumbnail 
        : `${apiUrl}${item.thumbnail.startsWith('/') ? '' : '/'}${item.thumbnail}`;
      
      // Validate URL - if invalid, set to null to skip rendering
      if (!isValidUrl(thumbnailUrl)) {
        thumbnailUrl = null;
      }
    }

    return (
      <View style={styles.attachmentItem}>
        <View style={styles.attachmentHeader}>
          <View style={styles.attachmentInfo}>
            <Ionicons
              name={getFileIcon(item.file_type) as any}
              size={24}
              color={COLORS.primary}
            />
            <View style={styles.attachmentDetails}>
              <Text style={styles.attachmentName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.attachmentMeta}>
                {formatFileSize(item.file_size)} • {formatDate(item.created_at)}
              </Text>
            </View>
          </View>
          
          <View style={styles.attachmentActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDownload(item)}
              disabled={isDeleting}
            >
              <Ionicons name="download-outline" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => handleDelete(item)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={COLORS.error} />
              ) : (
                <Ionicons name="trash-outline" size={20} color={COLORS.error} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {thumbnailUrl && (
          <View style={styles.thumbnailContainer}>
            <Image
              source={{ uri: thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="document-outline" size={48} color={COLORS.gray} />
      <Text style={styles.emptyTitle}>No Attachments</Text>
      <Text style={styles.emptyText}>
        Upload files, images, or documents to attach them to this order.
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading attachments...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Attachments</Text>
        <Text style={styles.count}>{attachments.length} files</Text>
      </View>

      {attachments.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={attachments}
          renderItem={renderAttachment}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      )}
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
  count: {
    fontSize: 14,
    color: COLORS.gray,
  },
  listContainer: {
    padding: 16,
  },
  attachmentItem: {
    backgroundColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  attachmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attachmentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  attachmentDetails: {
    marginLeft: 12,
    flex: 1,
  },
  attachmentName: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.darkGray,
  },
  attachmentMeta: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 2,
  },
  attachmentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: COLORS.white,
  },
  deleteButton: {
    backgroundColor: COLORS.errorLight,
  },
  thumbnailContainer: {
    marginTop: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: 120,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 12,
  },
});
