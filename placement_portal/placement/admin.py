# placement/admin.py
from django.contrib import admin
from .models import (
    Student, Job, JobApplication, Mentor, Gallery, Statistics,
    ContactSubmission, Announcement
)
from django.utils.html import format_html
from django.contrib import admin
from .models import Announcement
from django.utils.html import format_html
import csv
from django.http import HttpResponse



# ---------------------------
# STUDENTS
# ---------------------------
@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = [
        'full_name', 'email', 'unique_code', 'lakshya_status',
        'course_name', 'course_commenced_at', 'mode_of_study', 'lakshya_campus',
        'lakshya_passout_year', 'created_at'
    ]
    list_filter = [
        'lakshya_status', 'mode_of_study', 'lakshya_campus',
        'highest_qualification', 'gender', 'year_of_graduation', 'created_at'
    ]
    search_fields = ['full_name', 'email', 'unique_code', 'mobile_number', 'course_name']
    readonly_fields = ['unique_code', 'created_at', 'updated_at']

    fieldsets = (
        ('Basic Details', {
            'fields': ('resume', 'full_name', 'email', 'mobile_number', 'alt_contact', 'date_of_birth', 'gender')
        }),
        ('Educational Background', {
            'fields': (
                'highest_qualification', 'highest_qualification_other', 'year_of_graduation',
                'institution_name', 'institution_name_other', 'specialization', 'specialization_other',
                'lakshya_status', 'additional_certifications'
            )
        }),
        ('Lakshya Details', {
            'fields': (
                'course_name', 'course_commenced_at', 'course_year', 'mode_of_study', 'lakshya_campus',
                'other_campus_name', 'lakshya_passout_year'
            ),
            'classes': ('collapse',)
        }),
        ('Skillset & Interest Areas', {
            'fields': (
                'excel_proficiency', 'powerbi_proficiency', 'accounting_software_proficiency',
                'financial_reporting_proficiency', 'tax_proficiency', 'auditing_proficiency', 'ifrs_proficiency',
                'skillsets', 'other_skillset'
            )
        }),
        ('Work Experience', {
            'fields': (
                'work_experience', 'job_title', 'company_name', 'work_duration', 'key_responsibilities',
                'current_ctc', 'expected_ctc', 'certificates'
            )
        }),
        ('Placement Preferences', {
            'fields': (
                'preferred_job_role', 'preferred_job_location', 'open_to_relocation',
                'reference', 'reference_other', 'consent_to_data_usage'
            )
        }),
        ('System Information', {
            'fields': ('unique_code', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    actions = ['export_students_csv']

    @admin.action(description="Export selected students to CSV (includes Alumni fields)")
    def export_students_csv(self, request, queryset):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename=students_export.csv'
        writer = csv.writer(response)
        headers = [
            'full_name','email','mobile_number','unique_code',
            'lakshya_status','course_name','course_commenced_at','course_year','mode_of_study',
            'lakshya_campus','other_campus_name','lakshya_passout_year',
            'highest_qualification','year_of_graduation','institution_name','specialization',
            'excel_proficiency','powerbi_proficiency','accounting_software_proficiency',
            'financial_reporting_proficiency','tax_proficiency','auditing_proficiency','ifrs_proficiency',
            'work_experience','job_title','company_name','work_duration',
            'preferred_job_role','preferred_job_location','open_to_relocation',
            'created_at'
        ]
        writer.writerow(headers)
        for s in queryset:
            writer.writerow([
                s.full_name, s.email, s.mobile_number, s.unique_code,
                s.lakshya_status, s.course_name, s.course_commenced_at, s.course_year, s.mode_of_study,
                s.lakshya_campus, s.other_campus_name, s.lakshya_passout_year,
                s.highest_qualification, s.year_of_graduation, s.institution_name, s.specialization,
                s.excel_proficiency, s.powerbi_proficiency, s.accounting_software_proficiency,
                s.financial_reporting_proficiency, s.tax_proficiency, s.auditing_proficiency, s.ifrs_proficiency,
                s.work_experience, s.job_title, s.company_name, s.work_duration,
                s.preferred_job_role, s.preferred_job_location, s.open_to_relocation,
                s.created_at,
            ])
        return response


# ---------------------------
# JOBS  (updated to new schema)
# ---------------------------
@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ('title', 'company', 'location', 'experience', 'last_date', 'is_active')
    list_filter = ('location', 'experience', 'last_date', 'is_active')
    search_fields = ('title', 'company', 'location', 'required_skills')
    ordering = ('-last_date', '-id')

    fieldsets = (
        ('Job Information', {
            'fields': ('title', 'company', 'location', 'experience')
        }),
        ('Requirements', {
            'fields': ('required_skills',)
        }),
        ('Application', {
            'fields': ('apply_link',)
        }),
        ('Attachments & Dates', {
            'fields': ('jd_file', 'last_date', 'is_active')  # is_active shown read-only conceptually
        }),
    )

    readonly_fields = ('is_active',)  # value comes from save() logic

    actions = ['force_recompute_status']

    @admin.action(description="Recompute Active/Inactive from last_date")
    def force_recompute_status(self, request, queryset):
        updated = 0
        from django.utils import timezone
        today = timezone.localdate()
        for job in queryset:
            old = job.is_active
            job.is_active = (job.last_date is None) or (job.last_date >= today)
            if job.is_active != old:
                job.save(update_fields=['is_active'])
                updated += 1
        self.message_user(request, f"{updated} job(s) updated.")


# ---------------------------
# JOB APPLICATIONS
# ---------------------------
@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = ('student_full_name', 'job_title', 'company', 'status', 'applied_at')
    list_filter = ('status', 'applied_at', 'job__company')
    search_fields = ('student__full_name', 'student__email', 'job__title', 'job__company')
    readonly_fields = ('applied_at',)

    def student_full_name(self, obj):
        return obj.student.full_name
    student_full_name.short_description = 'Student'

    def job_title(self, obj):
        return obj.job.title
    job_title.short_description = 'Job Title'

    def company(self, obj):
        return obj.job.company
    company.short_description = 'Company'


# ---------------------------
# MENTORS
# ---------------------------
@admin.register(Mentor)
class MentorAdmin(admin.ModelAdmin):
    list_display = ('name', 'company', 'designation', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    search_fields = ('name', 'company', 'designation')
    ordering = ('order', 'name')
    fields = ('name', 'company', 'designation', 'photo', 'order', 'is_active')

    actions = ['make_active', 'make_inactive']

    @admin.action(description="Mark selected mentors as ACTIVE")
    def make_active(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} mentor(s) marked active.")

    @admin.action(description="Mark selected mentors as INACTIVE")
    def make_inactive(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f"{updated} mentor(s) marked inactive.")


# ---------------------------
# GALLERY
# ---------------------------
@admin.register(Gallery)
class GalleryAdmin(admin.ModelAdmin):
    list_display = ('title', 'media_type', 'program_name', 'is_featured', 'uploaded_at')
    list_filter = ('media_type', 'is_featured', 'uploaded_at', 'program_name')
    search_fields = ('title', 'program_name', 'description')
    readonly_fields = ('uploaded_at',)
    fieldsets = (
        ('Media Information', {
            'fields': ('title', 'media_type', 'media_file', 'media_url', 'description')
        }),
        ('Program Details', {
            'fields': ('program_name', 'is_featured')
        }),
        ('System Information', {
            'fields': ('uploaded_at',),
            'classes': ('collapse',)
        }),
    )


# ---------------------------
# STATISTICS
# ---------------------------
@admin.register(Statistics)
class StatisticsAdmin(admin.ModelAdmin):
    list_display = ('label', 'value', 'icon', 'order', 'is_active')
    list_filter = ('is_active', 'order')
    search_fields = ('label', 'value', 'description')
    fieldsets = (
        ('Statistics Information', {
            'fields': ('label', 'value', 'description')
        }),
        ('Display Settings', {
            'fields': ('icon', 'order', 'is_active')
        }),
    )



@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'starts_at', 'ends_at', 'created_at')
    list_filter = ('starts_at', 'ends_at', 'created_at')
    search_fields = ('title',)
    readonly_fields = ('created_at', 'thumb')
    ordering = ('-created_at',)

    fieldsets = (
        ('Details', {'fields': ('title',)}),
        ('Media', {'fields': ('image', 'thumb')}),
        ('Schedule', {'fields': ('starts_at', 'ends_at')}),
        ('System', {'fields': ('created_at',), 'classes': ('collapse',)}),
    )

    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" width="220" style="border-radius:6px;"/>', obj.image.url)
        return "—"
    thumb.short_description = "Preview"


# ... keep existing admin registrations ...

from .models import FAQSection, FAQ


class FAQInline(admin.TabularInline):
    model = FAQ
    extra = 1
    fields = ("question", "answer", "order", "is_active")
    show_change_link = True


@admin.register(FAQSection)
class FAQSectionAdmin(admin.ModelAdmin):
    list_display = ("name", "order", "is_active")
    list_editable = ("order", "is_active")
    search_fields = ("name", "description")
    inlines = [FAQInline]
    ordering = ("order", "name")


@admin.register(FAQ)
class FAQAdmin(admin.ModelAdmin):
    list_display = ("short_q", "section", "order", "is_active", "created_at")
    list_filter = ("section", "is_active", "created_at")
    search_fields = ("question", "answer", "section__name")
    list_editable = ("order", "is_active")
    ordering = ("section__order", "order", "id")

    def short_q(self, obj):
        return (obj.question[:70] + "…") if len(obj.question) > 70 else obj.question
    short_q.short_description = "Question"


# placement/admin.py
from django.contrib import admin
from .models import ContactSubmission

@admin.register(ContactSubmission)
class ContactSubmissionAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'subject', 'is_read', 'submitted_at')
    list_filter = ('is_read', 'submitted_at')
    search_fields = ('name', 'email', 'subject', 'message')
    readonly_fields = ('submitted_at',)
    fieldsets = (
        ('Contact Information', {
            'fields': ('name', 'email', 'subject', 'message')
        }),
        ('Status', {
            'fields': ('is_read',)
        }),
        ('System Information', {
            'fields': ('submitted_at',),
            'classes': ('collapse',)
        }),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).order_by('-submitted_at')


# placement/admin.py
from django.contrib import admin
from django.utils.html import format_html
from .models import Testimonial

@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ('name', 'designation', 'company', 'media_type', 'is_active', 'created_at', 'preview')
    list_filter = ('media_type', 'is_active', 'company')
    search_fields = ('name', 'designation', 'company', 'testimonial')

    def preview(self, obj):
        if obj.media_type == "image" and obj.photo:
            return format_html('<img src="{}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;" />', obj.photo.url)
        if obj.media_type == "video":
            label = obj.video_file.name.split('/')[-1] if obj.video_file else (obj.video_url or "—")
            return f"🎬 {label}"
        return "—"
    preview.short_description = "Preview"
