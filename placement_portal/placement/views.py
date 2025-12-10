# placement/views.py
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import viewsets, status, parsers, serializers, permissions, filters
from rest_framework.decorators import (
    action,
    api_view,
    permission_classes,
    throttle_classes,
    authentication_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView

from pypdf import PdfReader  # use pypdf on Python 3.13+
import docx
import re
import json
import logging
import threading

from .models import (
    Student, Job, JobApplication, Mentor, Gallery, Statistics, ContactSubmission,
    Announcement, Testimonial, FAQSection, FAQ
)

from .serializers import (
    StudentRegistrationSerializer,
    StudentSerializer,
    StudentVerifySerializer,
    StudentListSerializer,
    JobSerializer,
    JobListSerializer,
    JobApplicationSerializer,
    GallerySerializer,
    StatisticsSerializer,
    ContactSubmissionSerializer,
    UserSerializer,
    AnnouncementSerializer,
    AnnouncementListSerializer,
    TestimonialSerializer,
    FAQSectionSerializer,
    FAQSerializer,
)

# emails
from .emails import send_student_registration_email
from .emails_jobs import send_job_posted_to_all_students_async


# =========================
#   THROTTLES
# =========================

class RegistrationThrottle(ScopedRateThrottle):
    scope = "registration"   # set in settings.DEFAULT_THROTTLE_RATES.registration


class VerificationThrottle(ScopedRateThrottle):
    scope = "verification"   # set in settings.DEFAULT_THROTTLE_RATES.verification


class CheckUniqueThrottle(ScopedRateThrottle):
    scope = "check_unique"   # set in settings.DEFAULT_THROTTLE_RATES.check_unique


# =========================
#   UTIL: fire-and-forget
# =========================

def _fire_and_forget(fn, *args, **kwargs):
    """Run a callable in a daemon thread (simple background task)."""
    t = threading.Thread(target=fn, args=args, kwargs=kwargs, daemon=True)
    t.start()


# =========================
#   STUDENTS
# =========================

class StudentViewSet(viewsets.ModelViewSet):
    """
    /api/students/ endpoints:
      - list / retrieve / create / update / delete (auth required)
      - POST /api/students/register/              (public, throttled)
      - POST /api/students/verify/                (public, throttled; unique code only)
      - POST /api/students/verify-by-email-code/  (public, throttled; email + code + optional name)

    Extra public, self-service actions (no admin auth):
      - POST  /api/students/{id}/public-get/      (email+code verify → return full profile)
      - PATCH /api/students/{id}/public-update/   (email+code verify → update own fields + files)
    """
    queryset = Student.objects.all().order_by('-id')
    serializer_class = StudentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get_serializer_class(self):
        return StudentListSerializer if self.action == 'list' else StudentSerializer

    # ---------- Registration ----------
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        throttle_classes=[RegistrationThrottle],
    )
    def register(self, request):
        ser = StudentRegistrationSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        student = ser.save()  # must populate email, full_name, unique_code

        # Send welcome email AFTER DB commit, in a background thread (fast response).
        def _send_welcome():
            try:
                if getattr(student, "unique_code", None):
                    send_student_registration_email(student)
            except Exception:
                logging.getLogger(__name__).exception(
                    "Failed to send registration email to %s", student.email
                )

        transaction.on_commit(lambda: _fire_and_forget(_send_welcome))

        return Response(
            {
                'message': 'Registration successful!',
                'unique_code': student.unique_code,
                'student_id': student.id
            },
            status=status.HTTP_201_CREATED,
        )

    # ---------- Verifications ----------
    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        throttle_classes=[VerificationThrottle],
    )
    def verify(self, request):
        # unique-code only (legacy)
        ser = StudentVerifySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        code = ser.validated_data['unique_code']
        student = get_object_or_404(Student, unique_code__iexact=code)
        return Response(
            {
                'student_id': student.id,
                'name': student.full_name,
                'email': student.email,
                'phone': student.mobile_number,
            },
            status=status.HTTP_200_OK,
        )

    @action(
        detail=False,
        methods=['post'],
        permission_classes=[AllowAny],
        throttle_classes=[VerificationThrottle],
        url_path='verify-by-email-code',
    )
    def verify_by_email_code(self, request):
        """
        Body: { "email": "...", "unique_code": "...", "name": "optional" }
        Returns FULL StudentSerializer on success.
        """
        email = (request.data.get("email") or "").strip().lower()
        code  = (request.data.get("unique_code") or "").strip().upper()
        name  = (request.data.get("name") or "").strip().lower()

        if not email or not code:
            return Response({"detail": "Email and unique code are required."}, status=status.HTTP_400_BAD_REQUEST)

        student = Student.objects.filter(email__iexact=email, unique_code__iexact=code).first()
        if not student:
            return Response({"detail": "Invalid email or code."}, status=status.HTTP_404_NOT_FOUND)

        if name and name not in (student.full_name or "").lower():
            return Response({"detail": "Name does not match our records."}, status=status.HTTP_400_BAD_REQUEST)

        return Response(StudentSerializer(student).data, status=status.HTTP_200_OK)

    # ---------- Public, self-service helpers (no admin auth) ----------

    def _verify_self(self, student, request):
        """shared verification: email + unique_code (+ optional name)"""
        email = (request.data.get("email") or "").strip().lower()
        code  = (request.data.get("unique_code") or "").strip().upper()
        name  = (request.data.get("name") or "").strip().lower()

        if not email or not code:
            return False, Response({"detail": "Email and unique code are required."}, status=status.HTTP_400_BAD_REQUEST)

        if student.email.lower() != email or student.unique_code.upper() != code:
            return False, Response({"detail": "Invalid email or code."}, status=status.HTTP_400_BAD_REQUEST)

        if name and name not in (student.full_name or "").lower():
            return False, Response({"detail": "Name does not match our records."}, status=status.HTTP_400_BAD_REQUEST)

        return True, None

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[AllowAny],
        throttle_classes=[VerificationThrottle],
        url_path='public-get',
    )
    def public_get(self, request, pk=None):
        """
        POST /api/students/{id}/public-get/
        Body: { email, unique_code, name? }
        """
        student = self.get_object()
        ok, error = self._verify_self(student, request)
        if not ok:
            return error
        return Response(StudentSerializer(student).data, status=status.HTTP_200_OK)

    @action(
        detail=True,
        methods=['patch', 'post'],
        permission_classes=[AllowAny],
        throttle_classes=[VerificationThrottle],
        url_path='public-update',
        parser_classes=[parsers.MultiPartParser, parsers.FormParser]
    )
    def public_update(self, request, pk=None):
        """
        PATCH /api/students/{id}/public-update/
        Accepts multipart (resume/certificates) + fields.
        Requires: email + unique_code (+ optional name) in the same request.
        """
        student = self.get_object()
        ok, error = self._verify_self(student, request)
        if not ok:
            return error

        allowed = {
            # identity
            "full_name","mobile_number","alt_contact","date_of_birth","gender",
            # education
            "highest_qualification","highest_qualification_other","year_of_graduation",
            "institution_name","institution_name_other","specialization","specialization_other",
            "additional_certifications",
            # lakshya
            "course_name","course_year","mode_of_study","lakshya_status","lakshya_campus",
            "other_campus_name","lakshya_passout_year",
            # skills
            "excel_proficiency","powerbi_proficiency","accounting_software_proficiency",
            "financial_reporting_proficiency","tax_proficiency","auditing_proficiency","ifrs_proficiency",
            "skillsets","other_skillset",
            # work
            "work_experience","job_title","company_name","work_duration","key_responsibilities",
            "current_ctc","expected_ctc",
            # preferences
            "preferred_job_role","preferred_job_location","open_to_relocation",
            "reference","reference_other","consent_to_data_usage",
        }

        data = request.data

        for key in allowed:
            if key not in data:
                continue
            val = data.get(key)

            if key in {"open_to_relocation","consent_to_data_usage"}:
                setattr(student, key, str(val).lower() in {"1","true","yes","on"})
            elif key == "skillsets":
                try:
                    parsed = json.loads(val)
                    if isinstance(parsed, list):
                        setattr(student, key, parsed)
                    else:
                        raise ValueError
                except Exception:
                    items = [s.strip() for s in str(val).split(",") if s.strip()]
                    setattr(student, key, items)
            else:
                setattr(student, key, val)

        # files
        if "resume" in request.FILES:
            student.resume = request.FILES["resume"]
        if "certificates" in request.FILES:
            student.certificates = request.FILES["certificates"]

        student.save()
        return Response(StudentSerializer(student).data, status=status.HTTP_200_OK)


# =========================
#   JOBS
# =========================

class JobViewSet(viewsets.ModelViewSet):
    """
    /api/jobs/
      - Public: list active & unexpired (or no last_date)
      - Admin/staff (auth): list ALL
      - POST /api/jobs/{id}/apply/
    """
    queryset = Job.objects.all().order_by('-id')
    serializer_class = JobSerializer
    permission_classes = [AllowAny]

    def get_serializer_class(self):
        return JobListSerializer if self.action == 'list' else JobSerializer

    def get_queryset(self):
        qs = Job.objects.all()
        if self.action == 'list':
            user = getattr(self.request, "user", None)
            if not (user and user.is_authenticated and user.is_staff):
                today = timezone.localdate()
                qs = qs.filter(is_active=True).filter(Q(last_date__gte=today) | Q(last_date__isnull=True))
                return qs.order_by('last_date', '-id')
        return qs.order_by('-id')

    def perform_create(self, serializer):
        job = serializer.save()
        # Fire AFTER DB commit, in a background thread (non-blocking for the request)
        transaction.on_commit(lambda: send_job_posted_to_all_students_async(job.id))

    def perform_update(self, serializer):
        serializer.save()

    @action(detail=True, methods=['post'], permission_classes=[AllowAny], url_path='apply')
    def apply(self, request, pk=None):
        unique_code = (request.data.get('unique_code') or '').strip().upper()
        if not unique_code:
            return Response({'error': 'unique_code is required'}, status=status.HTTP_400_BAD_REQUEST)

        job = self.get_object()
        today = timezone.localdate()
        if not job.is_active:
            return Response({'error': 'This job is not active'}, status=status.HTTP_400_BAD_REQUEST)
        if job.last_date and job.last_date < today:
            return Response({'error': 'Applications are closed for this job'}, status=status.HTTP_400_BAD_REQUEST)
        if getattr(job, 'apply_link', None):
            return Response({'error': 'This job must be applied via external link'}, status=status.HTTP_400_BAD_REQUEST)

        student = Student.objects.filter(unique_code__iexact=unique_code).first()
        if not student:
            return Response({'error': 'Invalid unique code'}, status=status.HTTP_400_BAD_REQUEST)

        if JobApplication.objects.filter(job=job, student=student).exists():
            return Response({'detail': 'You have already applied for this job'}, status=status.HTTP_200_OK)

        application = JobApplication.objects.create(job=job, student=student)
        ser = JobApplicationSerializer(application)
        return Response(ser.data, status=status.HTTP_201_CREATED)


class JobApplicationViewSet(viewsets.ModelViewSet):
    queryset = JobApplication.objects.all().order_by('-id')
    serializer_class = JobApplicationSerializer
    permission_classes = [IsAuthenticated]


# =========================
#   MENTORS
# =========================

class MentorViewSet(viewsets.ModelViewSet):
    permission_classes = [AllowAny]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get_queryset(self):
        qs = Mentor.objects.all().order_by('order', 'name')
        if self.action in ["list", "retrieve"]:
            user = getattr(self.request, "user", None)
            if not (user and user.is_authenticated):
                qs = qs.filter(is_active=True)
        return qs

    def get_permissions(self):
        if self.action in ["list", "retrieve", "public"]:
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        from .serializers import MentorAdminSerializer, MentorPublicSerializer
        if self.action in ["list", "retrieve"]:
            user = getattr(self.request, "user", None)
            if user and user.is_authenticated:
                return MentorAdminSerializer
            return MentorPublicSerializer
        if self.action == "public":
            return MentorPublicSerializer
        return MentorAdminSerializer

    @action(detail=False, methods=["get"], permission_classes=[AllowAny])
    def public(self, request):
        from .serializers import MentorPublicSerializer
        qs = Mentor.objects.filter(is_active=True).order_by('order', 'name')
        ser = MentorPublicSerializer(qs, many=True)
        return Response(ser.data)


# =========================
#   GALLERY / STATS / CONTACT
# =========================

class GalleryViewSet(viewsets.ModelViewSet):
    queryset = Gallery.objects.all().order_by('-id')
    serializer_class = GallerySerializer
    permission_classes = [AllowAny]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get_queryset(self):
        qs = Gallery.objects.all()
        media_type = self.request.query_params.get('type')
        if media_type:
            qs = qs.filter(media_type=media_type)
        return qs.order_by('-id')


class StatisticsViewSet(viewsets.ModelViewSet):
    queryset = Statistics.objects.filter(is_active=True).order_by('-id')
    serializer_class = StatisticsSerializer
    permission_classes = [AllowAny]


class ContactSubmissionViewSet(viewsets.ModelViewSet):
    queryset = ContactSubmission.objects.all().order_by('-id')
    serializer_class = ContactSubmissionSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'message': 'Thank you for your message. We will get back to you soon!'}, status=status.HTTP_201_CREATED)


# =========================
#   ANNOUNCEMENTS
# =========================

class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.all().order_by('-id')
    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def get_serializer_class(self):
        return AnnouncementListSerializer if self.action in ['list', 'public'] else AnnouncementSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        ordering = self.request.query_params.get('ordering')
        if ordering:
            try:
                qs = qs.order_by(ordering)
            except Exception:
                pass
        return qs

    @action(detail=False, methods=['get'], permission_classes=[AllowAny], url_path='public')
    def public(self, request):
        now = timezone.now()
        started_q = Q(starts_at__lte=now) | Q(starts_at__isnull=True)
        not_ended_q = Q(ends_at__gte=now) | Q(ends_at__isnull=True)
        qs = Announcement.objects.filter(started_q & not_ended_q).order_by('-starts_at', '-id')
        ser = self.get_serializer(qs, many=True, context={'request': request})
        return Response(ser.data)


# =========================
#   ADMIN AUTH (JWT)
# =========================

class AdminTokenObtainPairView(TokenObtainPairView):
    """Returns { refresh, access } plus basic user info on successful login."""
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            username = request.data.get('username')
            try:
                user = User.objects.get(username=username)
                response.data['user'] = {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'is_staff': user.is_staff,
                    'is_superuser': user.is_superuser,
                }
            except User.DoesNotExist:
                pass
        return response


# =========================
#   INLINE UTILITIES
# =========================

@api_view(['GET'])
@authentication_classes([])                 # ensure no auth attempt (prevents 401 with stale tokens)
@permission_classes([AllowAny])
@throttle_classes([CheckUniqueThrottle])
def students_check_unique(request):
    email = (request.query_params.get('email') or '').strip().lower()
    mobile = (request.query_params.get('mobile') or '').strip()

    email_exists = Student.objects.filter(email__iexact=email).exists() if email else False
    normalized = "".join(ch for ch in mobile if ch.isdigit() or ch == "+")
    mobile_exists = Student.objects.filter(
        Q(mobile_number=mobile) | Q(mobile_number=normalized)
    ).exists() if mobile else False

    return Response({"email_exists": email_exists, "mobile_exists": mobile_exists})


@api_view(['POST'])
@authentication_classes([])                 # public utility
@permission_classes([AllowAny])
def parse_resume(request):
    """
    Accepts multipart form-data with either 'resume' (preferred) or 'file' as the upload field.
    """
    upload = request.FILES.get('resume') or request.FILES.get('file')
    if not upload:
        return JsonResponse({'error': "No file provided. Use field name 'resume' or 'file'."}, status=400)

    allowed_types = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    if upload.content_type not in allowed_types:
        return JsonResponse({'error': 'Invalid file type. Please upload PDF or Word document.'}, status=400)

    try:
        text = extract_text_from_file(upload)
        parsed = parse_resume_text(text)
        return JsonResponse(parsed)
    except Exception as e:
        return JsonResponse({'error': f'Error parsing resume: {str(e)}'}, status=500)


def extract_text_from_file(file):
    text = ""
    if file.content_type == 'application/pdf':
        reader = PdfReader(file)
        for page in reader.pages:
            text += (page.extract_text() or "") + "\n"
    elif file.content_type in (
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ):
        doc = docx.Document(file)
        for p in doc.paragraphs:
            text += (p.text or "") + "\n"
    return text


def parse_resume_text(text):
    parsed = {}
    name_patterns = [
        r'^([A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*)',
        r'Name[:\s]+([A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*)',
        r'Full Name[:\s]+([A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*)',
    ]
    for pat in name_patterns:
        m = re.search(pat, text, re.MULTILINE | re.IGNORECASE)
        if m:
            parsed['name'] = m.group(1).strip()
            break

    m = re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b', text)
    if m:
        parsed['email'] = m.group(0)

    phone_pats = [
        r'(\+91[\s-]?[6-9]\d{9})',
        r'(\+91[\s-]?\d{5}[\s-]?\d{5})',
        r'(\d{10})',
        r'(\d{3}[\s-]?\d{3}[\s-]?\d{4})',
    ]
    for pat in phone_pats:
        m = re.search(pat, text)
        if m:
            parsed['phone'] = m.group(1).strip()
            break

    dob_pats = [
        r'Date of Birth[:\s]+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
        r'DOB[:\s]+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
        r'Born[:\s]+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
        r'Birth Date[:\s]+(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
        r'(\d{1,2}[/-]\d{1,2}[/-]\d{4})',
    ]
    for pat in dob_pats:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            parsed['dob'] = m.group(1).strip()
            break

    return parsed


from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser

from .models import Testimonial
from .serializers import TestimonialSerializer

class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)

class TestimonialViewSet(viewsets.ModelViewSet):
    """
    Admin CRUD:
      /api/testimonials/
    Public:
      /api/testimonials/public/
    """
    queryset = Testimonial.objects.all().order_by("-id")
    serializer_class = TestimonialSerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    @action(detail=False, methods=["get"], url_path="public", permission_classes=[permissions.AllowAny])
    def public(self, request, *args, **kwargs):
        qs = Testimonial.objects.filter(is_active=True).order_by("-id")
        serializer = self.get_serializer(qs, many=True, context={"request": request})
        return Response(serializer.data)

# =========================
#   FAQ
# =========================

class FAQSectionViewSet(viewsets.ModelViewSet):
    """
    /api/faq/sections/  (CRUD)
    /api/faq/sections/public/  -> active sections with active FAQs (for website)
    """
    queryset = FAQSection.objects.all().order_by("order", "name")
    serializer_class = FAQSectionSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    @action(detail=False, methods=["get"], permission_classes=[permissions.AllowAny])
    def public(self, request):
        sections = (
            FAQSection.objects
            .filter(is_active=True)
            .order_by("order", "name")
            .prefetch_related("faqs")
        )
        data = []
        for s in sections:
            active_faqs = [f for f in s.faqs.all() if f.is_active]
            data.append({
                "id": s.id,
                "name": s.name,
                "description": s.description,
                "order": s.order,
                "is_active": s.is_active,
                "faqs": FAQSerializer(active_faqs, many=True).data
            })
        return Response(data)


class FAQViewSet(viewsets.ModelViewSet):
    """
    /api/faq/questions/  (CRUD for FAQs)
    Optional query params: ?section=<id>&active=true
    """
    queryset = FAQ.objects.select_related("section").all().order_by("section__order", "order", "id")
    serializer_class = FAQSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        section_id = self.request.query_params.get("section")
        if section_id:
            qs = qs.filter(section_id=section_id)
        active = self.request.query_params.get("active")
        if active in ("1", "true", "True"):
            qs = qs.filter(is_active=True, section__is_active=True)
        return qs
# =========================

# placement/views.py
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from django.core.mail import send_mail
from django.conf import settings

from .models import ContactSubmission
from .serializers import ContactSubmissionSerializer

class IsStaffOrReadOnly(permissions.BasePermission):
    """
    Allow anyone to create; restrict list/retrieve/update/delete to staff.
    """
    def has_permission(self, request, view):
        if view.action == 'create':
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)

class ContactSubmissionViewSet(viewsets.ModelViewSet):
    queryset = ContactSubmission.objects.all().order_by('-submitted_at')
    serializer_class = ContactSubmissionSerializer
    permission_classes = [IsStaffOrReadOnly]

    def create(self, request, *args, **kwargs):
        """
        Public endpoint: save the submission and send emails.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        submission = serializer.save()

        name = submission.name
        email = submission.email
        subject = submission.subject
        message = submission.message

        admin_to = getattr(settings, 'CONTACT_TO_EMAIL', 'placement@iiclakshya.com')
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', admin_to)

        subject_line = f"[Contact] {name} — {subject}"
        body = (
            f"New contact submission\n\n"
            f"Name: {name}\n"
            f"Email: {email}\n"
            f"Subject: {subject}\n\n"
            f"Message:\n{message}\n"
        )

        try:
            # Notify admin
            send_mail(subject_line, body, from_email, [admin_to], fail_silently=False)

            # (Optional) Acknowledgement to sender
            if getattr(settings, 'CONTACT_SEND_ACK', True):
                ack_subject = "We received your message"
                ack_body = (
                    f"Hi {name},\n\n"
                    f"Thanks for contacting Lakshya. We’ve received your message "
                    f'about "{subject}" and will get back to you soon.\n\n'
                    f"— Team Lakshya"
                )
                send_mail(ack_subject, ack_body, from_email, [email], fail_silently=True)
        except Exception:
            # Don't break the API if email fails
            pass

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        obj = self.get_object()
        obj.is_read = True
        obj.save(update_fields=['is_read'])
        return Response({'status': 'marked as read'}, status=200)
