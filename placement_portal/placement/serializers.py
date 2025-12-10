# placement/serializers.py
from rest_framework import serializers
from django.contrib.auth.models import User
from django.utils import timezone
from django.db.models import Q
from .models import (
    Student, Job, JobApplication, Mentor, Gallery, Statistics,
    ContactSubmission, Announcement, Testimonial
)
import json
from .models import FAQSection, FAQ

# Canonical values the frontend should send for lakshya_status
LAKSHYA_STUDENT = "currently_studying"
LAKSHYA_ALUMNI = "alumni"
LAKSHYA_OTHER = "other"


# -----------------------------
# Student (LIST) – lightweight
# -----------------------------
class StudentListSerializer(serializers.ModelSerializer):
    """
    Slim serializer for admin listing/table views.
    Includes mode_of_study & lakshya_campus for dashboard grouping.
    """
    class Meta:
        model = Student
        fields = [
            "id",
            "full_name",
            "email",
            "unique_code",
            "highest_qualification",
            "mobile_number",
            "created_at",
            "mode_of_study",
            "lakshya_campus",
            # expose these for quick glance (optional but handy)
            "course_name",
            "course_commenced_at",
            "lakshya_passout_year",
        ]


# ------------------------------------
# Student (REGISTER) – public endpoint
# ------------------------------------
class StudentRegistrationSerializer(serializers.ModelSerializer):
    # Files may be omitted
    resume = serializers.FileField(required=False, allow_null=True)
    certificates = serializers.FileField(required=False, allow_null=True)

    # Strings that may arrive empty
    alt_contact = serializers.CharField(required=False, allow_blank=True)
    work_experience = serializers.CharField(required=False, allow_blank=True)
    job_title = serializers.CharField(required=False, allow_blank=True)
    company_name = serializers.CharField(required=False, allow_blank=True)
    key_responsibilities = serializers.CharField(required=False, allow_blank=True)
    other_skillset = serializers.CharField(required=False, allow_blank=True)
    reference_other = serializers.CharField(required=False, allow_blank=True)

    # Numbers that may arrive as '' and should become None
    work_duration = serializers.IntegerField(required=False, allow_null=True)
    lakshya_passout_year = serializers.IntegerField(required=False, allow_null=True)
    current_ctc = serializers.DecimalField(required=False, allow_null=True, max_digits=10, decimal_places=2)
    expected_ctc = serializers.DecimalField(required=False, allow_null=True, max_digits=10, decimal_places=2)

    # Course and Lakshya fields
    course_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    # NEW: Month & Year the course commenced
    # Accepts: "2022-08", "2022-08-01", "Aug 2022", "August 2022"
    course_commenced_at = serializers.DateField(
        required=False,
        allow_null=True,
        input_formats=['%Y-%m', '%Y-%m-%d', '%b %Y', '%B %Y'],
    )

    # kept for backward compatibility/dashboards if you still use it
    course_year = serializers.IntegerField(required=False, allow_null=True)

    mode_of_study = serializers.ChoiceField(choices=["online", "offline", "hybrid"], required=False, allow_null=True)
    lakshya_campus = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    other_campus_name = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    # May come as an array or a JSON-encoded string
    skillsets = serializers.JSONField(required=False, allow_null=True)

    # Frontend might send "true"/"false" strings; coerce to bool for model
    open_to_relocation = serializers.BooleanField(required=False)

    class Meta:
        model = Student
        fields = [
            # Basic
            "resume", "full_name", "email", "mobile_number", "alt_contact", "date_of_birth", "gender",
            # Education
            "highest_qualification", "highest_qualification_other", "year_of_graduation",
            "institution_name", "institution_name_other", "specialization", "specialization_other",
            "lakshya_status", "additional_certifications",
            # Lakshya/course
            "course_name", "course_commenced_at", "course_year", "mode_of_study",
            "lakshya_campus", "other_campus_name", "lakshya_passout_year",
            # Skills
            "excel_proficiency", "powerbi_proficiency", "accounting_software_proficiency",
            "financial_reporting_proficiency", "tax_proficiency", "auditing_proficiency", "ifrs_proficiency",
            "skillsets", "other_skillset",
            # Work
            "work_experience", "job_title", "company_name", "work_duration", "key_responsibilities",
            "current_ctc", "expected_ctc", "certificates",
            # Preferences
            "preferred_job_role", "preferred_job_location", "open_to_relocation",
            "reference", "reference_other", "consent_to_data_usage",
        ]

    # ---- Field-level validators ----

    def validate_email(self, value):
        # case-insensitive uniqueness
        if Student.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("student with this email already exists.")
        return value

    def validate_skillsets(self, value):
        """
        Accept list or JSON string; always return a list (possibly empty).
        """
        if value is None:
            return []
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                return parsed if isinstance(parsed, list) else []
            except json.JSONDecodeError:
                return []
        return value

    # ---- Object-level validator / normalizer ----

    def validate(self, attrs):
        # Normalize numeric '' -> None
        for key in ("work_duration", "lakshya_passout_year", "course_year"):
            if attrs.get(key) in ("", None):
                attrs[key] = None

        # Normalize decimals '' -> None
        for key in ("current_ctc", "expected_ctc"):
            if attrs.get(key) in ("", None):
                attrs[key] = None

        # Coerce open_to_relocation if missing
        if attrs.get("open_to_relocation") in (None, ""):
            attrs["open_to_relocation"] = False

        # Conditional requirements
        status_raw = (self.initial_data.get("lakshya_status") or "").lower()
        mode_raw = (self.initial_data.get("mode_of_study") or "").lower()

        if status_raw == LAKSHYA_STUDENT:
            # Require course_name, course_year, mode_of_study
            missing = []
            if not attrs.get("course_name"):
                missing.append("course_name")
            if attrs.get("course_year") in (None, ""):
                missing.append("course_year")
            if not attrs.get("mode_of_study"):
                missing.append("mode_of_study")
            # If offline, campus required
            if mode_raw == "offline" and not attrs.get("lakshya_campus"):
                missing.append("lakshya_campus")
            if missing:
                raise serializers.ValidationError({f: "This field is required." for f in missing})

            # Not applicable when currently studying
            attrs["other_campus_name"] = None

        elif status_raw == LAKSHYA_ALUMNI:
            # ✅ Alumni requires the same detailed fields seen in the second screenshot:
            # course_name, course_commenced_at, mode_of_study (+ campus if offline), lakshya_passout_year
            missing = []
            if not attrs.get("course_name"):
                missing.append("course_name")
            if not attrs.get("course_commenced_at"):
                missing.append("course_commenced_at")
            if not attrs.get("mode_of_study"):
                missing.append("mode_of_study")
            if attrs.get("lakshya_passout_year") in (None, ""):
                missing.append("lakshya_passout_year")
            if mode_raw == "offline" and not attrs.get("lakshya_campus"):
                missing.append("lakshya_campus")
            if missing:
                raise serializers.ValidationError({f: "This field is required." for f in missing})
            # not applicable for alumni
            attrs["other_campus_name"] = None

        elif status_raw == LAKSHYA_OTHER:
            # Ignore course fields; require other_campus_name
            if not attrs.get("other_campus_name"):
                raise serializers.ValidationError({"other_campus_name": "This field is required."})
            attrs["course_name"] = None
            attrs["course_commenced_at"] = None
            attrs["course_year"] = None
            attrs["mode_of_study"] = None
            attrs["lakshya_campus"] = None

        else:
            # Fallback: keep other_campus_name normalized
            attrs["other_campus_name"] = attrs.get("other_campus_name") or None

        # Work experience conditional checks
        we = (attrs.get("work_experience") or "").lower()
        if we and we != "fresher":
            for f in ("job_title", "company_name"):
                if not attrs.get(f):
                    raise serializers.ValidationError({f: "This field is required for experienced candidates."})
            if attrs.get("work_duration") in (None, ""):
                raise serializers.ValidationError({"work_duration": "This field is required for experienced candidates."})

        return attrs


# -----------------------------------------
# Student (FULL) – retrieve/create/update
# -----------------------------------------
class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = [
            "id",
            # Basic
            "resume", "full_name", "email", "mobile_number", "alt_contact", "date_of_birth", "gender",
            # Education
            "highest_qualification", "highest_qualification_other", "year_of_graduation",
            "institution_name", "institution_name_other", "specialization", "specialization_other",
            "lakshya_status", "additional_certifications",
            # Lakshya/course
            "course_name", "course_commenced_at", "course_year", "mode_of_study",
            "lakshya_campus", "other_campus_name", "lakshya_passout_year",
            # Skills
            "excel_proficiency", "powerbi_proficiency", "accounting_software_proficiency",
            "financial_reporting_proficiency", "tax_proficiency", "auditing_proficiency", "ifrs_proficiency",
            "skillsets", "other_skillset",
            # Work
            "work_experience", "job_title", "company_name", "work_duration", "key_responsibilities",
            "current_ctc", "expected_ctc", "certificates",
            # Preferences
            "preferred_job_role", "preferred_job_location", "open_to_relocation",
            "reference", "reference_other", "consent_to_data_usage",
            # System
            "unique_code", "created_at", "updated_at",
        ]
        read_only_fields = ["unique_code", "created_at", "updated_at"]


# ----------------------------
# Verification (by unique code)
# ----------------------------
class StudentVerifySerializer(serializers.Serializer):
    unique_code = serializers.CharField(max_length=8)

    def validate_unique_code(self, value):
        if not Student.objects.filter(unique_code=value).exists():
            raise serializers.ValidationError("Invalid unique code.")
        return value


# -----------------------------
# Jobs / Applications / Others
# -----------------------------
class JobSerializer(serializers.ModelSerializer):
    jd_file_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Job
        fields = [
            "id",
            "title",
            "company",
            "location",
            "required_skills",
            "experience",
            "apply_link",
            "jd_file",
            "jd_file_url",
            "last_date",
        ]

    def get_jd_file_url(self, obj):
        if not obj.jd_file:
            return ""
        request = self.context.get("request")
        url = obj.jd_file.url
        return request.build_absolute_uri(url) if request else url


class JobListSerializer(serializers.ModelSerializer):
    jd_file_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Job
        fields = [
            "id",
            "title",
            "company",
            "location",
            "required_skills",
            "experience",
            "apply_link",
            "jd_file",
            "jd_file_url",
            "last_date",
        ]

    def get_jd_file_url(self, obj):
        if not obj.jd_file:
            return ""
        request = self.context.get("request")
        url = obj.jd_file.url
        return request.build_absolute_uri(url) if request else url


class JobApplicationSerializer(serializers.ModelSerializer):
    # Student fields
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)
    student_phone = serializers.CharField(source="student.mobile_number", read_only=True)
    student_unique_code = serializers.CharField(source="student.unique_code", read_only=True)

    # Job fields
    job_title = serializers.CharField(source="job.title", read_only=True)
    job_company = serializers.CharField(source="job.company", read_only=True)

    class Meta:
        model = JobApplication
        fields = [
            "id",
            "student", "job", "applied_at", "status", "notes",
            # denormalized fields for the list/table
            "student_name", "student_email", "student_phone", "student_unique_code",
            "job_title", "job_company",
        ]
        read_only_fields = ["student", "job", "applied_at"]


class MentorAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mentor
        fields = ["id", "name", "company", "photo", "designation", "order", "is_active"]


class MentorPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mentor
        fields = ["id", "name", "company", "photo", "designation"]


# 🔓 All Gallery fields optional here
class GallerySerializer(serializers.ModelSerializer):
    title = serializers.CharField(required=False, allow_blank=True, default='')
    media_type = serializers.ChoiceField(
        choices=[('photo', 'Photo'), ('video', 'Video')],
        required=False, allow_blank=True, default=''
    )
    media_file = serializers.FileField(required=False, allow_null=True)
    media_url = serializers.URLField(required=False, allow_blank=True, allow_null=True)
    program_name = serializers.CharField(required=False, allow_blank=True, default='')
    description = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = Gallery
        fields = "__all__"


class StatisticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Statistics
        fields = "__all__"


class ContactSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactSubmission
        fields = "__all__"
        read_only_fields = ["submitted_at"]


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name"]


# -----------------------------
# Announcements (simplified)
# -----------------------------
class AnnouncementListSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            "id", "title", "image", "starts_at", "ends_at", "created_at",
            "image_url",
        ]

    def get_image_url(self, obj):
        if not obj.image:
            return ""
        request = self.context.get("request")
        url = obj.image.url
        return request.build_absolute_uri(url) if request else url


class AnnouncementSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Announcement
        fields = [
            "id", "title", "image", "starts_at", "ends_at", "created_at",
            "image_url",
        ]
        read_only_fields = ["created_at"]

    def get_image_url(self, obj):
        if not obj.image:
            return ""
        request = self.context.get("request")
        url = obj.image.url
        return request.build_absolute_uri(url) if request else url


from rest_framework import serializers
from .models import (
    Student, Job, JobApplication, Mentor, Gallery, Statistics,
    ContactSubmission, Announcement, Testimonial, FAQSection, FAQ
)


class FAQSerializer(serializers.ModelSerializer):
    section_name = serializers.CharField(source="section.name", read_only=True)

    class Meta:
        model = FAQ
        fields = [
            "id", "section", "section_name",
            "question", "answer", "order", "is_active", "created_at"
        ]
        read_only_fields = ["created_at"]


class FAQSectionSerializer(serializers.ModelSerializer):
    faqs = FAQSerializer(many=True, read_only=True)

    class Meta:
        model = FAQSection
        fields = ["id", "name", "description", "order", "is_active", "faqs"]


# placement/serializers.py
from rest_framework import serializers
from .models import ContactSubmission

class ContactSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactSubmission
        fields = "__all__"
        read_only_fields = ["submitted_at"]


# placement/serializers.py (keep imports as-is)

from rest_framework import serializers
from .models import Testimonial

class TestimonialSerializer(serializers.ModelSerializer):
    photo_url = serializers.SerializerMethodField(read_only=True)
    video_url_resolved = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Testimonial
        fields = [
            "id", "media_type", "name", "designation", "company",
            "testimonial", "photo", "photo_url",
            "video_file", "video_url", "video_url_resolved",
            "is_active", "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_photo_url(self, obj):
        request = self.context.get("request")
        if obj.photo and hasattr(obj.photo, "url"):
            url = obj.photo.url
            return request.build_absolute_uri(url) if request else url
        return ""

    def get_video_url_resolved(self, obj):
        request = self.context.get("request")
        if obj.video_file and hasattr(obj.video_file, "url"):
            url = obj.video_file.url
            return request.build_absolute_uri(url) if request else url
        return obj.video_url or ""
