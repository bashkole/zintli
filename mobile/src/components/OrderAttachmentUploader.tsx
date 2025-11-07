import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../constants/colors';

interface OrderAttachmentUploaderProps {
  orderId: string;
  onUploadSuccess?: (attachment: any) => void;
  onUploadError?: (error: string) => void;
  maxFileSize?: number; // in MB
  allowedTypes?: string[];
}

interface Attachment {
  id: string;
  name: string;
  file: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

/**
 * OrderAttachmentUploader Component
 * Handles file uploads for order attachments including images and documents
 */
export default function OrderAttachmentUploader({
  orderId,
  onUploadSuccess,
  onUploadError,
  maxFileSize = 10, // 10MB default
  allowedTypes = ['image/*', 'application/pdf', 'text/*'],
}: OrderAttachmentUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please grant camera roll permissions to upload images.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  };

  const handleImageUpload = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      onUploadError?.('Failed to select image');
    }
  };

  const handleDocumentUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: allowedTypes,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Document picker error:', error);
      onUploadError?.('Failed to select document');
    }
  };

  const uploadFile = async (file: any) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Check file size
      const fileSizeMB = file.fileSize ? file.fileSize / (1024 * 1024) : 0;
      if (fileSizeMB > maxFileSize) {
        throw new Error(`File size exceeds ${maxFileSize}MB limit`);
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.mimeType || 'application/octet-stream',
        name: file.name || 'attachment',
      } as any);
      formData.append('name', file.name || 'Attachment');
      formData.append('file_type', file.mimeType || 'application/octet-stream');

      // Upload to backend
      const { API_CONFIG, buildUrl } = await import('../config/api');
      const response = await fetch(
        buildUrl(API_CONFIG.DJANGO_BASE_URL, `/api/shopping-list/${orderId}/upload_attachment/`),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Token ${await getAuthToken()}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }

      const attachment = await response.json();
      onUploadSuccess?.(attachment);
      setUploadProgress(100);
      
      Alert.alert('Success', 'File uploaded successfully');
    } catch (error) {
      console.error('Upload error:', error);
      onUploadError?.(error.message || 'Upload failed');
      Alert.alert('Upload Failed', error.message || 'Please try again');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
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

  const showUploadOptions = () => {
    Alert.alert(
      'Upload Attachment',
      'Choose the type of file to upload',
      [
        {
          text: 'Camera',
          onPress: () => handleCameraCapture(),
        },
        {
          text: 'Photo Library',
          onPress: handleImageUpload,
        },
        {
          text: 'Documents',
          onPress: handleDocumentUpload,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleCameraCapture = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please grant camera permissions to take photos.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Camera error:', error);
      onUploadError?.('Failed to capture image');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]}
        onPress={showUploadOptions}
        disabled={isUploading}
      >
        <View style={styles.uploadContent}>
          {isUploading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="cloud-upload-outline" size={24} color={COLORS.primary} />
          )}
          <Text style={styles.uploadText}>
            {isUploading ? 'Uploading...' : 'Upload Attachment'}
          </Text>
        </View>
      </TouchableOpacity>

      {isUploading && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${uploadProgress}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>{uploadProgress}%</Text>
        </View>
      )}

      <Text style={styles.helpText}>
        Max file size: {maxFileSize}MB • Supported: Images, PDFs, Documents
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 8,
    marginVertical: 8,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: COLORS.lightGray,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  uploadButtonDisabled: {
    opacity: 0.6,
  },
  uploadContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  progressContainer: {
    marginTop: 12,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.lightGray,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  progressText: {
    textAlign: 'center',
    marginTop: 4,
    fontSize: 12,
    color: COLORS.gray,
  },
  helpText: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 12,
    color: COLORS.gray,
  },
});
