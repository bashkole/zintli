"""
Contract tests for order workflow actions
Task T005: Contract test order workflow actions
"""
import json
from decimal import Decimal
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from cookbook.models import ShoppingListRecipe, Space, Recipe, Food, Unit


class OrderWorkflowContractTests(TestCase):
    """Contract tests for order workflow API endpoints"""
    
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
        
        # Authenticate client
        self.client.force_authenticate(user=self.user)
    
    def test_submit_order_success(self):
        """Test submitting an order for approval"""
        url = reverse('shopping-list-recipe-submit', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'submitted')
        self.assertIsNotNone(response.data['submitted_at'])
        
        # Verify database state
        self.shopping_list.refresh_from_db()
        self.assertEqual(self.shopping_list.status, 'submitted')
        self.assertIsNotNone(self.shopping_list.submitted_at)
    
    def test_submit_order_validation_error(self):
        """Test submitting order with validation errors"""
        # Create empty shopping list
        empty_list = ShoppingListRecipe.objects.create(
            name='Empty List',
            created_by=self.user,
            space=self.space,
            status='draft'
        )
        
        url = reverse('shopping-list-recipe-submit', kwargs={'pk': empty_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_approve_order_success(self):
        """Test approving a submitted order"""
        # First submit the order
        self.shopping_list.status = 'submitted'
        self.shopping_list.save()
        
        url = reverse('shopping-list-recipe-approve', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'approved')
        self.assertIsNotNone(response.data['approved_at'])
        self.assertEqual(response.data['approved_by'], self.user.id)
        
        # Verify database state
        self.shopping_list.refresh_from_db()
        self.assertEqual(self.shopping_list.status, 'approved')
        self.assertIsNotNone(self.shopping_list.approved_at)
        self.assertEqual(self.shopping_list.approved_by, self.user)
    
    def test_approve_order_invalid_state(self):
        """Test approving order in invalid state"""
        # Try to approve a draft order
        url = reverse('shopping-list-recipe-approve', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_complete_order_success(self):
        """Test completing an approved order"""
        # First submit and approve the order
        self.shopping_list.status = 'approved'
        self.shopping_list.approved_by = self.user
        self.shopping_list.save()
        
        url = reverse('shopping-list-recipe-complete', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'completed')
        self.assertIsNotNone(response.data['completed_at'])
        
        # Verify database state
        self.shopping_list.refresh_from_db()
        self.assertEqual(self.shopping_list.status, 'completed')
        self.assertIsNotNone(self.shopping_list.completed_at)
    
    def test_cancel_order_success(self):
        """Test cancelling an order with reason"""
        url = reverse('shopping-list-recipe-cancel', kwargs={'pk': self.shopping_list.pk})
        data = {'reason': 'Budget exceeded'}
        
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'cancelled')
        self.assertIsNotNone(response.data['cancelled_at'])
        self.assertEqual(response.data['rejected_reason'], 'Budget exceeded')
        
        # Verify database state
        self.shopping_list.refresh_from_db()
        self.assertEqual(self.shopping_list.status, 'cancelled')
        self.assertIsNotNone(self.shopping_list.cancelled_at)
        self.assertEqual(self.shopping_list.rejected_reason, 'Budget exceeded')
    
    def test_calculate_totals_success(self):
        """Test recalculating order totals"""
        url = reverse('shopping-list-recipe-calculate', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('subtotal', response.data)
        self.assertIn('tax_amount', response.data)
        self.assertIn('total', response.data)
        
        # Verify database state
        self.shopping_list.refresh_from_db()
        self.assertIsNotNone(self.shopping_list.subtotal)
        self.assertIsNotNone(self.shopping_list.tax_amount)
        self.assertIsNotNone(self.shopping_list.total)
    
    def test_order_not_found(self):
        """Test accessing non-existent order"""
        url = reverse('shopping-list-recipe-submit', kwargs={'pk': 99999})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
    
    def test_unauthorized_access(self):
        """Test accessing order without authentication"""
        self.client.force_authenticate(user=None)
        
        url = reverse('shopping-list-recipe-submit', kwargs={'pk': self.shopping_list.pk})
        
        response = self.client.post(url, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
