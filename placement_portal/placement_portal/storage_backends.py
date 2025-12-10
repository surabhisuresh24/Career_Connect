# placement_portal/storage_backends.py
import os
from storages.backends.s3boto3 import S3Boto3Storage

class MediaRootS3Boto3Storage(S3Boto3Storage):
    """
    Default storage for MEDIA files.
    Files are stored under the S3_BASE_PREFIX (e.g., 'uploads/dev').
    """
    # Virtual “folder” root inside the bucket (prefix):
    location = os.getenv("S3_BASE_PREFIX", "uploads/dev")

    # Safer defaults for resumes/images
    default_acl = "private"      # keep objects private; URLs will be presigned
    file_overwrite = False       # don’t overwrite files with same name
    custom_domain = False        # use S3 domain (not CloudFront)
