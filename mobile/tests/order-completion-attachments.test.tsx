/**
 * Integration tests for order completion with attachments in mobile app
 * Task T010: Integration test order completion with attachments in mobile app tests
 */

import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import OrdersScreen from '../app/(tabs)/orders';
import { BackendAPIService } from '../src/services/backend-api';
import * as ImagePicker from 'expo-image-picker';

// Mock dependencies
jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));

jest.mock('../src/services/backend-api', () => ({
  BackendAPIService: jest.fn(),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  MediaTypeOptions: {
    Images: 'Images',
    All: 'All',
  },
  ImagePickerResult: {
    cancelled: false,
    assets: [
      {
        uri: 'file:///test/image.jpg',
        width: 100,
        height: 100,
        type: 'image',
      },
    ],
  },
}));

jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  Alert: {
    alert: jest.fn(),
  },
}));

describe('Order Completion with Attachments Integration Tests', () => {
  let mockRouter: any;
  let mockBackendService: any;

  beforeEach(() => {
    mockRouter = {
      push: jest.fn(),
      back: jest.fn(),
    };
    (useRouter as jest.Mock).mockReturnValue(mockRouter);

    mockBackendService = {
      getShoppingListRecipes: jest.fn(),
      completeOrder: jest.fn(),
      uploadOrderAttachment: jest.fn(),
      getOrderAttachments: jest.fn(),
      deleteOrderAttachment: jest.fn(),
    };
    (BackendAPIService as jest.Mock).mockImplementation(() => mockBackendService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should show completion button for approved orders', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });
  });

  it('should complete order without attachments', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    const completedOrder = {
      ...mockOrder,
      status: 'completed',
      completed_at: '2024-01-15T12:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.completeOrder.mockResolvedValue(completedOrder);

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    await waitFor(() => {
      expect(mockBackendService.completeOrder).toHaveBeenCalledWith(1);
    });
  });

  it('should upload receipt attachment from camera', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.uploadOrderAttachment.mockResolvedValue({
      id: 1,
      attachment_type: 'receipt',
      file_url: '/media/order_attachments/test_receipt.jpg',
      uploaded_at: '2024-01-15T12:00:00Z',
    });

    // Mock camera permissions and image picker
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      cancelled: false,
      assets: [
        {
          uri: 'file:///test/receipt.jpg',
          width: 100,
          height: 100,
          type: 'image',
        },
      ],
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting camera option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cameraButton = buttons.find(b => b.text === 'Take Photo');
      if (cameraButton && cameraButton.onPress) {
        cameraButton.onPress();
      }
    });

    await waitFor(() => {
      expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalled();
      expect(ImagePicker.launchCameraAsync).toHaveBeenCalled();
    });
  });

  it('should upload receipt attachment from gallery', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.uploadOrderAttachment.mockResolvedValue({
      id: 1,
      attachment_type: 'receipt',
      file_url: '/media/order_attachments/test_receipt.jpg',
      uploaded_at: '2024-01-15T12:00:00Z',
    });

    // Mock gallery permissions and image picker
    (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
      cancelled: false,
      assets: [
        {
          uri: 'file:///test/receipt.jpg',
          width: 100,
          height: 100,
          type: 'image',
        },
      ],
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting gallery option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const galleryButton = buttons.find(b => b.text === 'Choose from Gallery');
      if (galleryButton && galleryButton.onPress) {
        galleryButton.onPress();
      }
    });

    await waitFor(() => {
      expect(ImagePicker.requestMediaLibraryPermissionsAsync).toHaveBeenCalled();
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled();
    });
  });

  it('should handle camera permission denied', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);

    // Mock camera permission denied
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'denied',
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting camera option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cameraButton = buttons.find(b => b.text === 'Take Photo');
      if (cameraButton && cameraButton.onPress) {
        cameraButton.onPress();
      }
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Permission Required',
        'Camera access is required to take photos. Please enable it in settings.',
        [{ text: 'OK' }]
      );
    });
  });

  it('should handle image picker cancellation', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);

    // Mock image picker cancellation
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      cancelled: true,
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting camera option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cameraButton = buttons.find(b => b.text === 'Take Photo');
      if (cameraButton && cameraButton.onPress) {
        cameraButton.onPress();
      }
    });

    await waitFor(() => {
      expect(mockBackendService.uploadOrderAttachment).not.toHaveBeenCalled();
    });
  });

  it('should upload attachment and complete order', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    const completedOrder = {
      ...mockOrder,
      status: 'completed',
      completed_at: '2024-01-15T12:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.uploadOrderAttachment.mockResolvedValue({
      id: 1,
      attachment_type: 'receipt',
      file_url: '/media/order_attachments/test_receipt.jpg',
      uploaded_at: '2024-01-15T12:00:00Z',
    });
    mockBackendService.completeOrder.mockResolvedValue(completedOrder);

    // Mock successful image picker
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      cancelled: false,
      assets: [
        {
          uri: 'file:///test/receipt.jpg',
          width: 100,
          height: 100,
          type: 'image',
        },
      ],
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting camera option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cameraButton = buttons.find(b => b.text === 'Take Photo');
      if (cameraButton && cameraButton.onPress) {
        cameraButton.onPress();
      }
    });

    await waitFor(() => {
      expect(mockBackendService.uploadOrderAttachment).toHaveBeenCalledWith(1, {
        file: 'file:///test/receipt.jpg',
        attachment_type: 'receipt',
        description: 'Receipt for completed order',
      });
      expect(mockBackendService.completeOrder).toHaveBeenCalledWith(1);
    });
  });

  it('should handle upload failure gracefully', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.uploadOrderAttachment.mockRejectedValue(new Error('Upload failed'));

    // Mock successful image picker
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      cancelled: false,
      assets: [
        {
          uri: 'file:///test/receipt.jpg',
          width: 100,
          height: 100,
          type: 'image',
        },
      ],
    });

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting camera option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const cameraButton = buttons.find(b => b.text === 'Take Photo');
      if (cameraButton && cameraButton.onPress) {
        cameraButton.onPress();
      }
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Upload Failed',
        'Upload failed',
        [{ text: 'OK' }]
      );
    });
  });

  it('should display existing attachments for completed orders', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'completed',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
      completed_at: '2024-01-15T12:00:00Z',
    };

    const mockAttachments = [
      {
        id: 1,
        attachment_type: 'receipt',
        description: 'Receipt for completed order',
        uploaded_at: '2024-01-15T12:00:00Z',
        file_url: '/media/order_attachments/test_receipt.jpg',
        thumbnail_url: '/media/order_attachments/thumbnails/test_receipt.jpg',
      },
    ];

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getOrderAttachments.mockResolvedValue(mockAttachments);

    const { getByTestId, getByText } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('attachments-list-1')).toBeTruthy();
      expect(getByText('Receipt for completed order')).toBeTruthy();
    });
  });

  it('should allow deleting attachments', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'completed',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
      completed_at: '2024-01-15T12:00:00Z',
    };

    const mockAttachments = [
      {
        id: 1,
        attachment_type: 'receipt',
        description: 'Receipt for completed order',
        uploaded_at: '2024-01-15T12:00:00Z',
        file_url: '/media/order_attachments/test_receipt.jpg',
        thumbnail_url: '/media/order_attachments/thumbnails/test_receipt.jpg',
      },
    ];

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.getOrderAttachments.mockResolvedValue(mockAttachments);
    mockBackendService.deleteOrderAttachment.mockResolvedValue({});

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('delete-attachment-1')).toBeTruthy();
    });

    // Press delete button
    const deleteButton = getByTestId('delete-attachment-1');
    fireEvent.press(deleteButton);

    // Mock user confirmation
    Alert.alert.mockImplementation((title, message, buttons) => {
      const confirmButton = buttons.find(b => b.text === 'Delete');
      if (confirmButton && confirmButton.onPress) {
        confirmButton.onPress();
      }
    });

    await waitFor(() => {
      expect(mockBackendService.deleteOrderAttachment).toHaveBeenCalledWith(1);
    });
  });

  it('should handle completion without attachments', async () => {
    const mockOrder = {
      id: 1,
      name: 'Test Order',
      status: 'approved',
      subtotal: '100.00',
      tax_amount: '20.00',
      total: '120.00',
      submitted_at: '2024-01-15T10:00:00Z',
      approved_at: '2024-01-15T11:00:00Z',
    };

    const completedOrder = {
      ...mockOrder,
      status: 'completed',
      completed_at: '2024-01-15T12:00:00Z',
    };

    mockBackendService.getShoppingListRecipes.mockResolvedValue([mockOrder]);
    mockBackendService.completeOrder.mockResolvedValue(completedOrder);

    const { getByTestId } = render(<OrdersScreen />);

    await waitFor(() => {
      expect(getByTestId('complete-order-1')).toBeTruthy();
    });

    // Press complete button
    const completeButton = getByTestId('complete-order-1');
    fireEvent.press(completeButton);

    // Mock user selecting "Complete without receipt" option
    Alert.alert.mockImplementation((title, message, buttons) => {
      const noReceiptButton = buttons.find(b => b.text === 'Complete without receipt');
      if (noReceiptButton && noReceiptButton.onPress) {
        noReceiptButton.onPress();
      }
    });

    await waitFor(() => {
      expect(mockBackendService.completeOrder).toHaveBeenCalledWith(1);
      expect(mockBackendService.uploadOrderAttachment).not.toHaveBeenCalled();
    });
  });
});
