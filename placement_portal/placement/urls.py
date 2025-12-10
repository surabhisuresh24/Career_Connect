# placement/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    StudentViewSet,
    JobViewSet,
    JobApplicationViewSet,
    MentorViewSet,
    GalleryViewSet,
    StatisticsViewSet,
    ContactSubmissionViewSet,
    AnnouncementViewSet,
    TestimonialViewSet,
    FAQSectionViewSet,
    FAQViewSet,
    AdminTokenObtainPairView,
    students_check_unique,
    parse_resume,
)

router = DefaultRouter()
router.register(r"students", StudentViewSet, basename="students")
router.register(r"jobs", JobViewSet, basename="jobs")
router.register(r"applications", JobApplicationViewSet, basename="applications")
router.register(r"mentors", MentorViewSet, basename="mentors")
router.register(r"gallery", GalleryViewSet, basename="gallery")
router.register(r"statistics", StatisticsViewSet, basename="statistics")
router.register(r"contact", ContactSubmissionViewSet, basename="contact")
router.register(r"announcements", AnnouncementViewSet, basename="announcements")
router.register(r"testimonials", TestimonialViewSet, basename="testimonials")
router.register(r"faq/sections", FAQSectionViewSet, basename="faq-sections")
router.register(r"faq/questions", FAQViewSet, basename="faq-questions")

urlpatterns = [
    path("", include(router.urls)),

    # JWT
    path("token/", AdminTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # Utilities
    path("students/check-unique/", students_check_unique, name="students-check-unique"),

    # ✅ expose here at /api/parse-resume/
    path("parse-resume/", parse_resume, name="parse-resume"),
]
