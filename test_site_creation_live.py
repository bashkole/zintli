#!/usr/bin/env python3
"""
Live test script to verify site creation works after fixes
"""
import requests
import json
import time

# Test configuration
BASE_URL = "http://localhost:18080"
API_URL = f"{BASE_URL}/ai/v1"

def test_site_creation_live():
    """Test site creation with the current backend"""
    
    # Test data that matches what mobile app sends
    site_data = {
        'name': 'Test Site Live',
        'organization': 1,  # Assuming organization with ID 1 exists
        'address': '123 Test Street, Test City, 12345',
        'country': 'US',
        'region': 'CA',
        'is_active': True
    }
    
    print("🧪 Testing site creation with live backend...")
    print(f"URL: {API_URL}/site/")
    print(f"Data: {json.dumps(site_data, indent=2)}")
    
    try:
        # First, let's check if the API is responding
        print("\n1. Testing API connectivity...")
        response = requests.get(f"{API_URL}/site/", timeout=10)
        print(f"   GET /site/ status: {response.status_code}")
        
        if response.status_code == 200:
            print("   ✅ API is responding")
        else:
            print(f"   ⚠️  API returned {response.status_code}")
        
        # Now test site creation
        print("\n2. Testing site creation...")
        response = requests.post(
            f"{API_URL}/site/",
            headers={'Content-Type': 'application/json'},
            json=site_data,
            timeout=10
        )
        
        print(f"   Status Code: {response.status_code}")
        print(f"   Response: {response.text[:200]}...")
        
        if response.status_code == 201:
            print("   ✅ Site creation test PASSED")
            response_data = response.json()
            print(f"   Created site with ID: {response_data.get('id')}")
            return True
        elif response.status_code == 400:
            print("   ❌ Site creation test FAILED - Validation error")
            print(f"   Error details: {response.text}")
            return False
        elif response.status_code == 500:
            print("   ❌ Site creation test FAILED - Server error")
            print(f"   Error details: {response.text}")
            return False
        else:
            print(f"   ❌ Site creation test FAILED - Unexpected status code")
            return False
            
    except requests.exceptions.ConnectionError:
        print("   ❌ Connection failed - Backend not running or not accessible")
        return False
    except requests.exceptions.Timeout:
        print("   ❌ Request timed out")
        return False
    except Exception as e:
        print(f"   ❌ Test failed with exception: {e}")
        return False

def test_site_creation_with_extra_fields():
    """Test site creation with extra fields that should be ignored"""
    
    # Test data with extra fields that should be filtered out
    site_data = {
        'name': 'Test Site with Extra Fields',
        'organization': 1,
        'address': '456 Extra Street, Extra City, 54321',
        'country': 'FR',
        'region': 'IDF',
        'is_active': True,
        # These fields should be ignored by the serializer
        'description': 'This should be ignored',
        'contact_phone': '+1234567890',
        'contact_email': 'test@example.com'
    }
    
    print("\n3. Testing site creation with extra fields...")
    print(f"   Data: {json.dumps(site_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{API_URL}/site/",
            headers={'Content-Type': 'application/json'},
            json=site_data,
            timeout=10
        )
        
        print(f"   Status Code: {response.status_code}")
        print(f"   Response: {response.text[:200]}...")
        
        if response.status_code == 201:
            print("   ✅ Site creation with extra fields test PASSED")
            response_data = response.json()
            print(f"   Created site with ID: {response_data.get('id')}")
            return True
        else:
            print(f"   ❌ Site creation with extra fields test FAILED - Status: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"   ❌ Test failed with exception: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Running Live Site Creation Tests")
    print("=" * 50)
    
    # Wait a moment for backend to be ready
    print("⏳ Waiting for backend to be ready...")
    time.sleep(2)
    
    # Run tests
    test1_result = test_site_creation_live()
    test2_result = test_site_creation_with_extra_fields()
    
    print("\n" + "=" * 50)
    print("📊 Test Results:")
    print(f"   Basic site creation: {'✅ PASSED' if test1_result else '❌ FAILED'}")
    print(f"   Site creation with extra fields: {'✅ PASSED' if test2_result else '❌ FAILED'}")
    
    if test1_result and test2_result:
        print("\n🎉 All tests PASSED! Site creation is working correctly.")
    else:
        print("\n⚠️  Some tests FAILED. Check the backend logs for more details.")
        print("   Run: docker logs zintli_backend --tail 20")
