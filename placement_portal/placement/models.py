from django.db import models
from django.contrib.auth.models import User
import string
import random
from django.core.exceptions import ValidationError
from django.utils import timezone


def generate_unique_code():
    """Generate a unique 8-character alphanumeric code"""
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        if not Student.objects.filter(unique_code=code).exists():
            return code


class Student(models.Model):
    # Basic Details
    resume = models.FileField(upload_to='resumes/', blank=True, null=True)
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    mobile_number = models.CharField(max_length=15)
    alt_contact = models.CharField(max_length=15, blank=True)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=[('Male', 'Male'), ('Female', 'Female'), ('Other', 'Other')])

    # Educational Background
    highest_qualification = models.CharField(max_length=100)
    highest_qualification_other = models.CharField(max_length=200, blank=True)
    year_of_graduation = models.IntegerField()
    institution_name = models.CharField(max_length=200)
    institution_name_other = models.CharField(max_length=200, blank=True)
    specialization = models.CharField(max_length=100, blank=True)
    specialization_other = models.CharField(max_length=200, blank=True)

    # Connection to Lakshya (driver field: currently_studying | alumni | other)
    lakshya_status = models.CharField(max_length=100)

    additional_certifications = models.TextField(blank=True)

    # Lakshya-specific fields
    course_name = models.CharField(max_length=200, blank=True, null=True)

    # NEW: precise Month & Year of course commencement (stored as the first day of the month)
    course_commenced_at = models.DateField(blank=True, null=True)

    course_year = models.IntegerField(blank=True, null=True)  # kept for backward compatibility / dashboards

    MODE_CHOICES = [('online', 'Online'), ('offline', 'Offline'), ('hybrid', 'Hybrid')]
    mode_of_study = models.CharField(max_length=50, choices=MODE_CHOICES, blank=True, null=True)

    CAMPUS_CHOICES = [
        ('Kochi', 'Kochi'), ('Kannur', 'Kannur'), ('Calicut', 'Calicut'), ('Kottayam', 'Kottayam'),
        ('Thrissur', 'Thrissur'), ('Trivandrum', 'Trivandrum'), ('Bangalore', 'Bangalore'), ('Coimbatore', 'Coimbatore'),
    ]
    lakshya_campus = models.CharField(max_length=100, choices=CAMPUS_CHOICES, blank=True, null=True)

    # For non-Lakshya students (when lakshya_status == "other")
    other_campus_name = models.CharField(max_length=200, blank=True, null=True)

    lakshya_passout_year = models.IntegerField(blank=True, null=True)

    # Skillset & Interest Areas
    excel_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    powerbi_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    accounting_software_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    financial_reporting_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    tax_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    auditing_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    ifrs_proficiency = models.IntegerField(choices=[(i, i) for i in range(1, 6)])

    skillsets = models.JSONField(default=list)
    other_skillset = models.CharField(max_length=200, blank=True)

    # Work Experience
    work_experience = models.CharField(max_length=50, blank=True)
    job_title = models.CharField(max_length=200, blank=True)
    company_name = models.CharField(max_length=200, blank=True)
    work_duration = models.IntegerField(null=True, blank=True)
    key_responsibilities = models.TextField(blank=True)
    current_ctc = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    expected_ctc = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    # Certificate Upload
    certificates = models.FileField(upload_to='certificates/', blank=True, null=True)

    # Placement Preferences
    preferred_job_role = models.CharField(max_length=200)
    preferred_job_location = models.CharField(max_length=100)
    open_to_relocation = models.BooleanField(default=False)
    reference = models.CharField(max_length=100)
    reference_other = models.CharField(max_length=200, blank=True)
    consent_to_data_usage = models.BooleanField(default=False)

    # System fields
    unique_code = models.CharField(max_length=8, unique=True, default=generate_unique_code)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        super().clean()
        if self.work_experience and self.work_experience.lower() != 'fresher':
            if not self.job_title:
                raise ValidationError({'job_title': 'Job title is required for experienced candidates'})
            if not self.company_name:
                raise ValidationError({'company_name': 'Company name is required for experienced candidates'})
            if self.work_duration in (None, ''):
                raise ValidationError({'work_duration': 'Work duration is required for experienced candidates'})

    def __str__(self):
        return f"{self.full_name} ({self.unique_code})"

# =========================
# JOB (updated to requested fields)
# =========================
# keep your other fields as-is
class Job(models.Model):
    title = models.CharField(max_length=200)
    company = models.CharField(max_length=200)
    location = models.CharField(max_length=100)

    required_skills = models.TextField()
    experience = models.CharField(max_length=100)
    apply_link = models.URLField(blank=True)
    jd_file = models.FileField(upload_to='job_jd/', blank=True, null=True)

    last_date = models.DateField(null=True, blank=True)

    # NEW: persisted active flag (auto-managed in save())
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.title} at {self.company}"

    def save(self, *args, **kwargs):
        """
        Auto-toggle is_active based on last_date whenever we save.
        - If last_date is in the past -> inactive
        - If last_date is today/future -> active
        - If last_date is null -> active (treat as always open)
        """
        today = timezone.localdate()
        if self.last_date:
            self.is_active = self.last_date >= today
        else:
            self.is_active = True
        super().save(*args, **kwargs)


class JobApplication(models.Model):
    STATUS_CHOICES = [
        ('Applied', 'Applied'),
        ('Under Review', 'Under Review'),
        ('Shortlisted', 'Shortlisted'),
        ('Rejected', 'Rejected'),
        ('Selected', 'Selected')
    ]

    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    job = models.ForeignKey(Job, on_delete=models.CASCADE)
    applied_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Applied')
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = ['student', 'job']

    def __str__(self):
        return f"{self.student.full_name} applied for {self.job.title}"


class Mentor(models.Model):
    name = models.CharField(max_length=100)
    company = models.CharField(max_length=200, blank=True)
    photo = models.ImageField(upload_to='mentors/', blank=True, null=True)
    designation = models.CharField(max_length=200)

    # NEW control fields
    order = models.IntegerField(default=0)            # display order (lower shows first)
    is_active = models.BooleanField(default=True)     # show/hide on public site

    class Meta:
        ordering = ['order', 'name']  # respects display order on public list

    def __str__(self):
        return self.name


class Gallery(models.Model):
    MEDIA_TYPE_CHOICES = [
        ('photo', 'Photo'),
        ('video', 'Video')
    ]

    # 🔓 Make everything non-mandatory (blank allowed, safe defaults)
    title = models.CharField(max_length=200, blank=True, default='')
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES, blank=True, default='')
    media_file = models.FileField(upload_to='gallery/', blank=True, null=True)
    media_url = models.URLField(blank=True)
    program_name = models.CharField(max_length=200, blank=True, default='')
    description = models.TextField(blank=True, default='')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    is_featured = models.BooleanField(default=False)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        # Avoid empty title printing badly
        base = self.title or '(untitled)'
        prog = f" - {self.program_name}" if self.program_name else ''
        return f"{base}{prog}"


class Statistics(models.Model):
    label = models.CharField(max_length=100)
    value = models.CharField(max_length=50)
    icon = models.CharField(max_length=50, blank=True)
    description = models.TextField(blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.label}: {self.value}"


class ContactSubmission(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.name} - {self.subject}"


# ... (all your existing imports and models above remain unchanged)

# ---------------------------
# SIMPLE Announcements
# ---------------------------
# ... keep everything above unchanged ...

class Announcement(models.Model):
    title = models.CharField(max_length=200)
    image = models.ImageField(upload_to='announcements/')  # single image field
    starts_at = models.DateTimeField(blank=True, null=True)
    ends_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.starts_at and self.ends_at and self.starts_at > self.ends_at:
            raise ValidationError("starts_at must be before ends_at.")

    def __str__(self):
        return self.title

class FAQSection(models.Model):
    """
    FAQ group (e.g., Admissions, Placements, Fees).
    """
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name or f"Section #{self.pk}"


class FAQ(models.Model):
    """
    A single question/answer in a section.
    """
    section = models.ForeignKey(FAQSection, on_delete=models.CASCADE, related_name="faqs")
    question = models.CharField(max_length=500)
    answer = models.TextField()
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["section__order", "order", "id"]

    def __str__(self):
        return (self.question or f"FAQ #{self.pk}")[:80]
    

# placement/models.py
from django.db import models

class ContactSubmission(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.name} - {self.subject}"


# placement/models.py
from django.db import models

class Testimonial(models.Model):
    MEDIA_CHOICES = (("image", "Image"), ("video", "Video"))

    # NEW
    media_type = models.CharField(max_length=10, choices=MEDIA_CHOICES, default="image")

    # Common
    name = models.CharField(max_length=120)
    designation = models.CharField(max_length=120, blank=True)
    company = models.CharField(max_length=120, blank=True)

    # Image testimonial (what you already had)
    testimonial = models.TextField(blank=True)  # <-- allow blank so video-only is valid
    photo = models.ImageField(upload_to="testimonials/", blank=True, null=True)

    # NEW: video testimonial (either file or URL)
    video_file = models.FileField(upload_to="testimonials/videos/", blank=True, null=True)
    video_url = models.URLField(blank=True, default="")

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

    def __str__(self):
        return f"{self.name} ({self.media_type})"

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.media_type == "video":
            # require either file or url; allow no text photo
            if not (self.video_file or self.video_url.strip()):
                raise ValidationError("Provide a video file or a video URL for video testimonials.")
        else:
            # image mode: must have text; photo optional (you can enforce photo if you prefer)
            if not (self.testimonial or "").strip():
                raise ValidationError("Testimonial text is required for image testimonials.")
