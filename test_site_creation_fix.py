#!/usr/bin/env python3
"""
Test script to verify site creation fix works
"""
import requests
import json

# Test configuration
BASE_URL = "http://localhost:18080"
API_URL = f"{BASE_URL}/ai/v1"

def test_site_creation_with_extra_fields():
    """Test that site creation works even with extra fields that should be ignored"""
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    # Test data with extra fields that should be ignored
    site_data = {
        'name': 'Test Site',
        'organization': 1,  # Assuming organization with ID 1 exists
        'address': '123 Test Street, Test City, 12345',
        'country': 'US',
        'region': 'CA',
        'is_active': True,
        # These fields should be ignored by the serializer
        'description': 'This should be ignored',
        'contact_phone': '+1234567890',
        'contact_email': 'test@example.com'
    }
    
    print("Testing site creation with extra fields...")
    print(f"URL: {API_URL}/site/")
    print(f"Data: {json.dumps(site_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{API_URL}/site/",
            headers=headers,
            json=site_data
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Site creation with extra fields test PASSED")
            response_data = response.json()
            print(f"Created site with ID: {response_data.get('id')}")
            return True
        elif response.status_code == 400:
            print("❌ Site creation test FAILED - Validation error")
            print(f"Error details: {response.text}")
            return False
        else:
            print(f"❌ Site creation test FAILED - Unexpected status code")
            return False
            
    except Exception as e:
        print(f"❌ Test failed with exception: {e}")
        return False

def test_site_creation_minimal_fields():
    """Test site creation with only required fields"""
    
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'  # Replace with actual token
    }
    
    # Minimal test data with only required fields
    site_data = {
        'name': 'Minimal Test Site',
        'organization': 1,  # Assuming organization with ID 1 exists
        'country': 'US',
        'is_active': True
    }
    
    print("\nTesting site creation with minimal fields...")
    print(f"URL: {API_URL}/site/")
    print(f"Data: {json.dumps(site_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{API_URL}/site/",
            headers=headers,
            json=site_data
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Site creation with minimal fields test PASSED")
            response_data = response.json()
            print(f"Created site with ID: {response_data.get('id')}")
            return True
        else:
            print(f"❌ Site creation test FAILED - Status: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Test failed with exception: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Running Site Creation Fix Tests")
    print("=" * 50)
    
    # Note: These tests require valid authentication tokens
    # In a real scenario, you'd authenticate first to get a token
    
    print("⚠️  Note: These tests require valid authentication tokens")
    print("   To run these tests:")
    print("   1. Get a valid auth token from the API")
    print("   2. Replace 'YOUR_TOKEN_HERE' in the script")
    print("   3. Ensure test data (organization) exists")
    print()
    
    # Uncomment these lines to run actual tests with valid tokens:
    # test_site_creation_minimal_fields()
    # test_site_creation_with_extra_fields()
    
    print("✅ Test script ready - update tokens to run actual tests")
    print()
    print("🔧 Fixes Applied:")
    print("   1. Added to_internal_value() to SiteSerializer to ignore extra fields")
    print("   2. Fixed settings page to redirect to sites management instead of create-site")
    print("   3. Site creation should now work even with extra fields from older clients")
