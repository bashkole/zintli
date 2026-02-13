import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from app.config import get_settings

logger = logging.getLogger(__name__)


def _envelope_from(addr: str) -> str:
    """Extract envelope address from 'Name <email>' or return as-is."""
    if "<" in addr and ">" in addr:
        return addr[addr.index("<") + 1 : addr.index(">")].strip()
    return addr.strip()


def send_email(to_email: str, subject: str, body_text: str, body_html: str | None = None) -> bool:
    """Send email via SMTP. Returns True on success, False on failure (logs error)."""
    settings = get_settings()
    if not settings.smtp_host or not settings.smtp_user:
        logger.warning("SMTP not configured (EMAIL_HOST/EMAIL_HOST_USER). Skipping email.")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to_email
    msg.attach(MIMEText(body_text, "plain"))
    if body_html:
        msg.attach(MIMEText(body_html, "html"))

    from_addr = _envelope_from(settings.smtp_from)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as smtp:
            if settings.smtp_use_tls:
                smtp.starttls()
            if settings.smtp_user and settings.smtp_password:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.sendmail(from_addr, to_email, msg.as_string())
        logger.info("Email sent to %s: %s", to_email, subject)
        return True
    except Exception as exc:
        logger.warning("Failed to send email to %s: %s", to_email, exc)
        return False
