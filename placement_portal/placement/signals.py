# placement/signals.py
from django.db.models.signals import post_delete, pre_save, post_save
from django.dispatch import receiver
from .models import (
    Mentor, Gallery, Announcement, Student, Job, Testimonial
)
from .emails import send_student_registration_email


# --- storage-safe delete (works for local MEDIA and S3/GCS) ---
def delete_via_storage(file_field):
    """
    Delete the actual file using the field's storage backend.
    Does nothing if the field is empty.
    """
    if file_field and getattr(file_field, "name", None):
        file_field.delete(save=False)


def delete_old_on_change(model, instance, field_name):
    """
    If a file is being replaced on an existing instance, delete the old file.
    """
    if not instance.pk:
        return  # new instance
    try:
        old_instance = model.objects.get(pk=instance.pk)
    except model.DoesNotExist:
        return
    old_file = getattr(old_instance, field_name, None)
    new_file = getattr(instance, field_name, None)
    if old_file and old_file != new_file:
        # Only delete if no other instance still references the same stored file
        if not model.objects.exclude(pk=instance.pk).filter(**{field_name: old_file.name}).exists():
            delete_via_storage(old_file)


def delete_if_unreferenced(instance, model, field_name):
    """
    Delete the file of 'instance' if no other rows in 'model' reference the same file name.
    Use in post_delete.
    """
    file_field = getattr(instance, field_name, None)
    if file_field and getattr(file_field, "name", None):
        if not model.objects.exclude(pk=instance.pk).filter(**{field_name: file_field.name}).exists():
            delete_via_storage(file_field)


# -----------------------------
# DELETE files when instance is deleted
# -----------------------------
@receiver(post_delete, sender=Mentor)
def mentor_delete_file(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Mentor, "photo")


@receiver(post_delete, sender=Gallery)
def gallery_delete_file(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Gallery, "media_file")


@receiver(post_delete, sender=Announcement)
def announcement_delete_file(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Announcement, "image")


@receiver(post_delete, sender=Student)
def student_delete_files(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Student, "resume")
    delete_if_unreferenced(instance, Student, "certificates")


@receiver(post_delete, sender=Job)
def job_delete_jd(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Job, "jd_file")


# ✅ NEW: Testimonial photo deletion
@receiver(post_delete, sender=Testimonial)
def testimonial_delete_photo(sender, instance, **kwargs):
    delete_if_unreferenced(instance, Testimonial, "photo")


# -----------------------------
# DELETE old file when replaced (pre_save)
# -----------------------------
@receiver(pre_save, sender=Mentor)
def mentor_replace_file(sender, instance, **kwargs):
    delete_old_on_change(Mentor, instance, "photo")


@receiver(pre_save, sender=Gallery)
def gallery_replace_file(sender, instance, **kwargs):
    delete_old_on_change(Gallery, instance, "media_file")


@receiver(pre_save, sender=Announcement)
def announcement_replace_file(sender, instance, **kwargs):
    delete_old_on_change(Announcement, instance, "image")


@receiver(pre_save, sender=Student)
def student_replace_files(sender, instance, **kwargs):
    delete_old_on_change(Student, instance, "resume")
    delete_old_on_change(Student, instance, "certificates")


@receiver(pre_save, sender=Job)
def job_replace_jd(sender, instance, **kwargs):
    delete_old_on_change(Job, instance, "jd_file")


# ✅ NEW: Testimonial photo replacement
@receiver(pre_save, sender=Testimonial)
def testimonial_replace_photo(sender, instance, **kwargs):
    delete_old_on_change(Testimonial, instance, "photo")


# -----------------------------
# ✅ NEW: Send welcome email with unique code after Student creation
# -----------------------------
@receiver(post_save, sender=Student)
def send_student_email_on_create(sender, instance, created, **kwargs):
    """
    Send the welcome email from yadhu.k@iiclakshya.com once a Student
    is created and a unique_code exists.

    Note: If your unique_code is generated only AFTER the first save,
    consider moving email sending to the view after code generation,
    or implement logic to detect transition from empty -> populated.
    """
    if created and getattr(instance, "unique_code", None):
        try:
            send_student_registration_email(instance)
        except Exception:
            # send_student_registration_email already logs failures.
            pass
