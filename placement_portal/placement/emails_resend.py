# placement/emails_resend.py
import os
import resend
from django.conf import settings

# Pull the API key from environment
resend.api_key = os.getenv("RESEND_API_KEY")

def send_html(to, subject, html, text: str = "", from_email: str | None = None):
    """
    Send an HTML (+ optional text) email via Resend.
    `to` may be a string or a list of addresses.
    """
    if not resend.api_key:
        raise RuntimeError("RESEND_API_KEY is missing. Add it to your .env file.")

    if isinstance(to, str):
        to = [to]

    sender = from_email or f"IIC Lakshya <{getattr(settings, 'EMAIL_HOST_USER', 'no-reply@iiclakshya.com')}>"

    params = {
        "from": sender,
        "to": to,
        "subject": subject,
        "html": html,
    }
    if text:
        params["text"] = text

    return resend.Emails.send(params)
