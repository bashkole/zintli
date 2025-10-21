"""
Contract tests for order attachments API
Task T006: Contract test order attachments API
"""
import json
import tempfile
from decimal import Decimal
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from rest_framework import status
from cookbook.models import ShoppingListRecipe, Space, Recipe, OrderAttachment


class OrderAttachmentsContractTests(TestCase):
    """Contract tests for order attachments API endpoints"""
    
    def setUp(self):
        """Set up test data"""
        self.client = APIClient()
        
        # Create test user
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        
        # Create test space
        self.space = Space.objects.create(
            name='Test Space',
            created_by=self.user
        )
        
        # Create test recipe
        self.recipe = Recipe.objects.create(
            name='Test Recipe',
            created_by=self.user,
            space=self.space
        )
        
        # Create test shopping list recipe
        self.shopping_list = ShoppingListRecipe.objects.create(
            name='Test Shopping List',
            recipe=self.recipe,
            created_by=self.user,
            space=self.space,
            status='draft'
        )
        
        # Create test file
        self.test_file = SimpleUploadedFile(
            "test_receipt.jpg",
            b"file_content",
            content_type="image/jpeg"
        )
        
        # Authenticate client
        self.client.force_authenticate(user=self.user)
    
    def test_upload_attachment_success(self):
        """Test uploading an attachment to an order"""
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        data = {
            'file': self.test_file,
            'attachment_type': 'receipt',
            'description': 'Test receipt upload'
        }
        
        response = self.client.post(url, data, format='multipart')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['attachment_type'], 'receipt')
        self.assertEqual(response.data['description'], 'Test receipt upload')
        self.assertEqual(response.data['uploaded_by'], self.user.id)
        self.assertIsNotNone(response.data['uploaded_at'])
        
        # Verify database state
        attachment = OrderAttachment.objects.get(id=response.data['id'])
        self.assertEqual(attachment.order, self.shopping_list)
        self.assertEqual(attachment.attachment_type, 'receipt')
        self.assertEqual(attachment.uploaded_by, self.user)
    
    def test_upload_attachment_invalid_file_type(self):
        """Test uploading invalid file type"""
        invalid_file = SimpleUploadedFile(
            "test.txt",
            b"file_content",
            content_type="text/plain"
        )
        
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        data = {
            'file': invalid_file,
            'attachment_type': 'receipt'
        }
        
        response = self.client.post(url, data, format='multipart')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_upload_attachment_file_too_large(self):
        """Test uploading file that's too large"""
        large_file = SimpleUploadedFile(
            "large_file.jpg",
            b"x" * (26 * 1024 * 1024),  # 26MB
            content_type="image/jpeg"
        )
        
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        data = {
            'file': large_file,
            'attachment_type': 'receipt'
        }
        
        response = self.client.post(url, data, format='multipart')
        
        self.assertEqual(response.status_code, status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        self.assertIn('error', response.data)
    
    def test_list_attachments_success(self):
        """Test listing attachments for an order"""
        # Create test attachment
        attachment = OrderAttachment.objects.create(
            order=self.shopping_list,
            file=self.test_file,
            attachment_type='receipt',
            description='Test receipt',
            uploaded_by=self.user,
            space=self.space
        )
        
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], attachment.id)
        self.assertEqual(response.data[0]['attachment_type'], 'receipt')
    
    def test_list_attachments_empty(self):
        """Test listing attachments for order with no attachments"""
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)
    
    def test_get_attachment_details_success(self):
        """Test getting attachment details and download URL"""
        attachment = OrderAttachment.objects.create(
            order=self.shopping_list,
            file=self.test_file,
            attachment_type='receipt',
            description='Test receipt',
            uploaded_by=self.user,
            space=self.space
        )
        
        url = reverse('order-attachment-detail', kwargs={'pk': attachment.pk})
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], attachment.id)
        self.assertEqual(response.data['attachment_type'], 'receipt')
        self.assertIn('download_url', response.data)
    
    def test_delete_attachment_success(self):
        """Test deleting an attachment"""
        attachment = OrderAttachment.objects.create(
            order=self.shopping_list,
            file=self.test_file,
            attachment_type='receipt',
            description='Test receipt',
            uploaded_by=self.user,
            space=self.space
        )
        
        url = reverse('order-attachment-detail', kwargs={'pk': attachment.pk})
        
        response = self.client.delete(url)
        
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        
        # Verify attachment is deleted
        self.assertFalse(OrderAttachment.objects.filter(id=attachment.id).exists())
    
    def test_delete_attachment_permission_denied(self):
        """Test deleting attachment uploaded by another user"""
        other_user = User.objects.create_user(
            username='otheruser',
            email='other@example.com',
            password='testpass123'
        )
        
        attachment = OrderAttachment.objects.create(
            order=self.shopping_list,
            file=self.test_file,
            attachment_type='receipt',
            description='Test receipt',
            uploaded_by=other_user,
            space=self.space
        )
        
        url = reverse('order-attachment-detail', kwargs={'pk': attachment.pk})
        
        response = self.client.delete(url)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
    
    def test_attachment_not_found(self):
        """Test accessing non-existent attachment"""
        url = reverse('order-attachment-detail', kwargs={'pk': 99999})
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
    
    def test_order_not_found(self):
        """Test uploading attachment to non-existent order"""
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': 99999})
        
        data = {
            'file': self.test_file,
            'attachment_type': 'receipt'
        }
        
        response = self.client.post(url, data, format='multipart')
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
    
    def test_unauthorized_access(self):
        """Test accessing attachments without authentication"""
        self.client.force_authenticate(user=None)
        
        url = reverse('shopping-list-recipe-attachments', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
