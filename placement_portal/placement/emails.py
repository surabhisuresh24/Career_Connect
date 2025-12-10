# placement/emails.py
import logging
from django.conf import settings
from django.template.loader import get_template
from django.template import TemplateDoesNotExist

logger = logging.getLogger(__name__)

# Try to import your Resend helper
_USE_RESEND = False
try:
    from .emails_resend import send_html as resend_send_html
    _USE_RESEND = True
except Exception as e:  # Resend not available
    logger.warning("Resend not available (%s). Falling back to Django email.", e)

def _render(template_name: str, context: dict, default: str) -> str:
    try:
        return get_template(template_name).render(context)
    except TemplateDoesNotExist:
        return default

def send_student_registration_email(student):
    """
    Send the welcome email with the student's unique code using your Jinja/Django templates:
      - templates/email/student_welcome.html
      - templates/email/student_welcome.txt
    Will use Resend if configured, otherwise falls back to Django's EmailMultiAlternatives.
    """
    subject = "Welcome to IIC Lakshya Placement Portal"

    ctx = {
        "name": student.full_name,
        "code": student.unique_code,
    }

    # Fallback bodies if templates are missing
    text_default = (
        "Welcome to IIC Lakshya Placement Portal\n\n"
        f"Dear {student.full_name},\n\n"
        "You have successfully completed your registration with IIC Lakshya.\n\n"
        f"Your unique registration code:\n{student.unique_code}\n\n"
        "Keep this code safe — you'll need it to explore jobs and manage your profile in the portal.\n\n"
        "Warm regards,\nTeam IIC Lakshya\n"
    )
    html_default = (
        f"<h2>Welcome to IIC Lakshya Placement Portal</h2>"
        f"<p>Dear <strong>{student.full_name}</strong>,</p>"
        f"<p>You have successfully completed your registration with IIC Lakshya."
        f" Please find your unique registration code below:</p>"
        f"<div style='margin:16px 0; padding:16px; background:#f3f4f6; border:1px dashed #2563eb; border-radius:8px; text-align:center;'>"
        f"  <div style='font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:28px; letter-spacing:2px; color:#2563eb; font-weight:700;'>"
        f"    {student.unique_code}"
        f"  </div>"
        f"</div>"
        f"<p>Keep this code safe — you'll need it to explore jobs and manage your profile in the portal.</p>"
        f"<p>Warm regards,<br/>Team IIC Lakshya</p>"
    )

    # Render templates
    text_body = _render("email/student_welcome.txt", ctx, text_default)
    html_body = _render("email/student_welcome.html", ctx, html_default)

    # Prefer Resend if available
    if _USE_RESEND and getattr(settings, "RESEND_API_KEY", None):
        try:
            from_email = getattr(settings, "RESEND_FROM", "placement@iiclakshya.com")
            resp = resend_send_html(
                to=student.email,
                subject=subject,
                html=html_body,
                text=text_body,
                from_email=from_email,
            )
            logger.info("Registration email sent via Resend to %s (%s)", student.email, resp.get("id"))
            return
        except Exception:
            logger.exception("Resend send failed for %s; will try Django email backend.", student.email)

    # Fallback: Django EmailMultiAlternatives (SMTP/console depending on settings)
    from django.core.mail import EmailMultiAlternatives
    try:
        msg = EmailMultiAlternatives(subject, text_body, settings.DEFAULT_FROM_EMAIL, [student.email])
        msg.attach_alternative(html_body, "text/html")
        msg.send(fail_silently=False)
        logger.info("Registration email sent via Django backend to %s", student.email)
    except Exception:
        logger.exception("Failed to send registration email to %s", student.email)
