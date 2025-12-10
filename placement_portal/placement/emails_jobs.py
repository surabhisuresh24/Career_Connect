# placement/emails_jobs.py
import time
import threading
import logging
from typing import Iterable, Sequence, Tuple

from django.conf import settings
from django.template.loader import get_template
from django.template import TemplateDoesNotExist

from .emails_resend import send_html
from .models import Student, Job

# Tune these for your Resend plan
BATCH_SIZE = 200                # recipients per batch
PAUSE_BETWEEN_BATCHES = 1.0     # seconds between batches

log = logging.getLogger(__name__)


def _render_or_default(job: Job) -> Tuple[str, str]:
    """
    Render templates/email/job_posted.* if present, else use safe defaults.
    Adds log lines so you can confirm which path was used.
    Returns (html, txt) but the caller will send HTML only to avoid
    text being displayed above the card in some clients.
    """
    title = job.title or "New Job Opportunity"
    company = job.company or "IIC Lakshya"
    loc = job.location or "-"
    exp = job.experience or "-"
    skills = job.required_skills or "-"
    last_date = getattr(job, "last_date", None)
    apply_link = getattr(job, "apply_link", None)

    # ---- Fallback HTML (only if templates are truly missing) ----
    html_default = (
        "<!-- FALLBACK DEFAULT (templates not found) -->"
        "<div style='font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif'>"
        f"<h2 style='margin:0 0 8px'>{company} — New Job Posted: {title}</h2>"
        f"<p style='margin:0 0 12px;color:#374151'>{company}</p>"
        "<div style='padding:12px;border:1px dashed #CBD5E1;border-radius:8px;margin-bottom:12px'>"
        f"<p style='margin:0 0 4px'><strong>Location:</strong> {loc}<br/>"
        f"<strong>Experience:</strong> {exp}<br/>"
        f"<strong>Skills:</strong> {skills}</p>"
        "</div>"
        f"{f'<p><a href=\"{apply_link}\" target=\"_blank\" rel=\"noopener\">Apply here</a></p>' if apply_link else ''}"
        f"{f'<p><strong>Application Deadline:</strong> {last_date}</p>' if last_date else ''}"
        "<p style='margin-top:16px;color:#6B7280'>This is an automated notification from "
        "<strong>IIC Lakshya Placement Portal</strong>.</p>"
        "</div>"
    )

    # ---- Fallback TXT ----
    txt_default = "\n".join(filter(None, [
        f"New Job Posted: {title}",
        company,
        f"Location: {loc}",
        f"Experience: {exp}",
        f"Skills: {skills}",
        f"Apply: {apply_link}" if apply_link else None,
        f"Application Deadline: {last_date}" if last_date else None,
        "",
        "— IIC Lakshya Placement Portal",
    ]))

    # ---- Try custom HTML template ----
    try:
        tmpl_html = get_template("email/job_posted.html")
        html = tmpl_html.render({"job": job})
        log.info("EMAILS_JOBS: Using custom template email/job_posted.html (%s)", getattr(tmpl_html, "origin", None))
    except TemplateDoesNotExist:
        log.warning("EMAILS_JOBS: Custom HTML template missing; using fallback DEFAULT.")
        html = html_default

    # ---- Try custom TXT template (kept for potential future multipart/alternative) ----
    try:
        tmpl_txt = get_template("email/job_posted.txt")
        txt = tmpl_txt.render({"job": job})
        log.info("EMAILS_JOBS: Using custom template email/job_posted.txt (%s)", getattr(tmpl_txt, "origin", None))
    except TemplateDoesNotExist:
        log.warning("EMAILS_JOBS: Custom TXT template missing; using fallback DEFAULT.")
        txt = txt_default

    # tiny marker for debugging in message source
    html += "<!-- RENDERED-VIA: placement.emails_jobs -->"
    return html, txt


def _send_batch(job: Job, recipients: Sequence[str]) -> None:
    if not recipients:
        return

    # Render both but SEND HTML ONLY to prevent clients showing text above card
    html, _txt = _render_or_default(job)
    sender = getattr(settings, "RESEND_FROM", "placement@iiclakshya.com")
    subject = f"{job.company or 'IIC Lakshya'} — New Job Posted: {job.title or 'Opportunity'}"

    for email in recipients:
        try:
            send_html(
                to=email,
                subject=subject,
                html=html,           # HTML only
                from_email=sender,
            )
        except Exception:
            # Keep going even if one fails
            log.exception("EMAILS_JOBS: Failed sending job email to %s", email)


def _worker(job_id: int, only_ids: Iterable[int] | None = None) -> None:
    try:
        job = Job.objects.get(id=job_id)
    except Job.DoesNotExist:
        log.error("EMAILS_JOBS: Job %s not found; aborting.", job_id)
        return

    qs = Student.objects.all().only("email")
    if only_ids:
        qs = qs.filter(id__in=list(only_ids))
    emails = [s.email for s in qs if s.email]

    total = len(emails)
    log.info("EMAILS_JOBS: Broadcasting job %s to %d recipients (batch=%d).", job_id, total, BATCH_SIZE)

    for i in range(0, total, BATCH_SIZE):
        _send_batch(job, emails[i: i + BATCH_SIZE])
        if i + BATCH_SIZE < total:
            time.sleep(PAUSE_BETWEEN_BATCHES)


def send_job_posted_to_all_students_async(job_id: int, student_ids: Iterable[int] | None = None) -> None:
    """
    Launch a daemon thread to broadcast the 'new job' email to all students
    (or only selected IDs if provided).
    """
    thread = threading.Thread(
        target=_worker,
        kwargs={"job_id": job_id, "only_ids": student_ids},
        name=f"job_notify_{job_id}",
        daemon=True,
    )
    thread.start()


# ---------- Convenience: one-off test send ----------
def _test_send(job_id: int, to_email: str) -> None:
    """
    Manually send ONE message to yourself to verify the HTML rendering.
    Usage (Django shell):
        from placement.emails_jobs import _test_send
        _test_send(job_id=123, to_email="you@iiclakshya.com")
    """
    job = Job.objects.get(id=job_id)
    html, _txt = _render_or_default(job)
    subject = f"TEST — {job.company or 'IIC Lakshya'} — New Job Posted: {job.title or 'Opportunity'}"
    sender = getattr(settings, "RESEND_FROM", "placement@iiclakshya.com")
    send_html(to=to_email, subject=subject, html=html, from_email=sender)  # HTML only
