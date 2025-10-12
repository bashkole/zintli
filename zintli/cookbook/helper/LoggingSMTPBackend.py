"""
Custom SMTP Email Backend with Enhanced Logging
Logs all email operations for debugging SMTP issues
"""

import logging
from django.core.mail.backends.smtp import EmailBackend as SMTPBackend
from django.conf import settings

logger = logging.getLogger('zintli.email')


class LoggingSMTPBackend(SMTPBackend):
    """
    SMTP Email Backend with comprehensive logging for debugging
    """
    
    def send_messages(self, email_messages):
        """
        Send messages with detailed logging
        """
        if not email_messages:
            logger.info("📧 No email messages to send")
            return 0
        
        logger.info(f"📧 ========== EMAIL SEND START ==========")
        logger.info(f"📧 Attempting to send {len(email_messages)} email(s)")
        logger.info(f"📧 SMTP Host: {settings.EMAIL_HOST}")
        logger.info(f"📧 SMTP Port: {settings.EMAIL_PORT}")
        logger.info(f"📧 SMTP User: {settings.EMAIL_HOST_USER}")
        logger.info(f"📧 USE_TLS: {settings.EMAIL_USE_TLS}")
        logger.info(f"📧 USE_SSL: {settings.EMAIL_USE_SSL}")
        logger.info(f"📧 From: {settings.DEFAULT_FROM_EMAIL}")
        
        for i, message in enumerate(email_messages, 1):
            logger.info(f"📧 --- Email {i}/{len(email_messages)} ---")
            logger.info(f"📧   To: {', '.join(message.to)}")
            logger.info(f"📧   Subject: {message.subject}")
            logger.info(f"📧   From: {message.from_email}")
            if message.cc:
                logger.info(f"📧   CC: {', '.join(message.cc)}")
            if message.bcc:
                logger.info(f"📧   BCC: {', '.join(message.bcc)}")
            if message.reply_to:
                logger.info(f"📧   Reply-To: {', '.join(message.reply_to)}")
            logger.info(f"📧   Body length: {len(message.body)} chars")
            if message.attachments:
                logger.info(f"📧   Attachments: {len(message.attachments)}")
        
        try:
            logger.info(f"📧 Connecting to SMTP server...")
            num_sent = super().send_messages(email_messages)
            
            if num_sent > 0:
                logger.info(f"✅ SUCCESS: {num_sent} email(s) sent successfully")
            else:
                logger.warning(f"⚠️ WARNING: 0 emails sent (may have failed silently)")
            
            logger.info(f"📧 ========== EMAIL SEND END ==========")
            return num_sent
            
        except Exception as e:
            logger.error(f"❌ EMAIL SEND FAILED")
            logger.error(f"❌ Error type: {type(e).__name__}")
            logger.error(f"❌ Error message: {str(e)}")
            logger.error(f"❌ SMTP Host: {settings.EMAIL_HOST}:{settings.EMAIL_PORT}")
            logger.error(f"❌ SMTP User: {settings.EMAIL_HOST_USER}")
            
            # Log common issues
            if "Authentication" in str(e) or "auth" in str(e).lower():
                logger.error(f"❌ ISSUE: Authentication failed - check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD")
            elif "Connection" in str(e) or "refused" in str(e).lower():
                logger.error(f"❌ ISSUE: Connection failed - check EMAIL_HOST and EMAIL_PORT")
            elif "tls" in str(e).lower() or "ssl" in str(e).lower():
                logger.error(f"❌ ISSUE: TLS/SSL error - check EMAIL_USE_TLS and EMAIL_USE_SSL settings")
            elif "timeout" in str(e).lower():
                logger.error(f"❌ ISSUE: Connection timeout - SMTP server may be unreachable")
            
            logger.error(f"📧 ========== EMAIL SEND END (FAILED) ==========")
            raise

