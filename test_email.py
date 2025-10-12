#!/usr/bin/env python
"""
Quick email test script for Zintli SMTP
Run inside Django container to test email configuration
"""

import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'recipes.settings')
sys.path.append('/opt/recipes')
django.setup()

from django.core.mail import send_mail
from django.conf import settings
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(levelname)s %(message)s'
)

logger = logging.getLogger(__name__)

def test_email_config():
    """Test email configuration"""
    print("\n" + "="*60)
    print("  ZINTLI SMTP TEST")
    print("="*60)
    print()
    print("📧 Email Configuration:")
    print(f"   Backend: {settings.EMAIL_BACKEND}")
    print(f"   Host: {settings.EMAIL_HOST}")
    print(f"   Port: {settings.EMAIL_PORT}")
    print(f"   User: {settings.EMAIL_HOST_USER}")
    print(f"   Use TLS: {settings.EMAIL_USE_TLS}")
    print(f"   Use SSL: {settings.EMAIL_USE_SSL}")
    print(f"   From: {settings.DEFAULT_FROM_EMAIL}")
    print()
    
    # Check if configured
    if not settings.EMAIL_HOST:
        print("❌ ERROR: EMAIL_HOST is not configured in .env file")
        return False
    
    if not settings.EMAIL_HOST_USER:
        print("❌ ERROR: EMAIL_HOST_USER is not configured in .env file")
        return False
    
    print("✅ Configuration looks good")
    print()
    
    # Ask for recipient
    recipient = input("📧 Enter recipient email address: ").strip()
    
    if not recipient:
        print("❌ No recipient provided")
        return False
    
    print()
    print(f"📧 Sending test email to: {recipient}")
    print(f"📧 Watch logs in another terminal with:")
    print(f"   docker-compose logs -f backend | grep '📧'")
    print()
    
    try:
        num_sent = send_mail(
            subject='Zintli SMTP Test Email',
            message='This is a test email from Zintli.\n\nIf you receive this, SMTP is working correctly!',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            fail_silently=False,
        )
        
        print()
        if num_sent > 0:
            print("✅ SUCCESS: Email sent!")
            print(f"✅ Sent {num_sent} email(s)")
            print()
            print("📬 Check your inbox:")
            print(f"   To: {recipient}")
            print(f"   From: {settings.DEFAULT_FROM_EMAIL}")
            print(f"   Subject: Zintli SMTP Test Email")
            print()
            print("💡 If not received:")
            print("   1. Check spam/junk folder")
            print("   2. Wait a few minutes")
            print("   3. Check email logs for errors")
        else:
            print("⚠️ WARNING: send_mail returned 0 (may have failed silently)")
        
        return True
        
    except Exception as e:
        print()
        print("❌ ERROR: Email send failed!")
        print(f"❌ Error: {str(e)}")
        print()
        print("🔍 Common Issues:")
        
        if "Authentication" in str(e) or "auth" in str(e).lower():
            print("   - Wrong username or password")
            print("   - Check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD in .env")
        elif "Connection" in str(e) or "refused" in str(e).lower():
            print("   - SMTP server unreachable")
            print("   - Check EMAIL_HOST and EMAIL_PORT in .env")
            print("   - Check firewall/network settings")
        elif "tls" in str(e).lower() or "ssl" in str(e).lower():
            print("   - TLS/SSL configuration issue")
            print("   - Try EMAIL_USE_TLS=0 and EMAIL_USE_SSL=1 (port 465)")
        else:
            print(f"   - Unknown issue: {str(e)}")
        
        return False

if __name__ == '__main__':
    try:
        success = test_email_config()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⚠️ Test cancelled by user")
        sys.exit(1)

