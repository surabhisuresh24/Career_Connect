"""
Django settings for placement_portal project.
"""

from pathlib import Path
from datetime import timedelta
import os

# --------------------------------------------------------------------------
# env helper
# --------------------------------------------------------------------------
try:
    from decouple import config as _config
    def env(key: str, default=None):
        return _config(key, default=default)
except Exception:  # pragma: no cover
    def env(key: str, default=None):
        return os.getenv(key, default)

# --------------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent

# --------------------------------------------------------------------------
# Load .env early (so AWS/Django settings can read it)
# --------------------------------------------------------------------------
try:
    from dotenv import load_dotenv
    load_dotenv(BASE_DIR / ".env")
except Exception:
    pass

# --------------------------------------------------------------------------
# Security / Debug
# --------------------------------------------------------------------------
SECRET_KEY = env("SECRET_KEY", "django-insecure-change-this-in-production")

DEBUG_RAW = env("DEBUG", "True")
DEBUG = DEBUG_RAW if isinstance(DEBUG_RAW, bool) else str(DEBUG_RAW).lower() == "true"

ALLOWED_HOSTS = env("ALLOWED_HOSTS", "localhost,127.0.0.1,0.0.0.0").split(",")

# --------------------------------------------------------------------------
# Applications
# --------------------------------------------------------------------------
INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # 3rd-party
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "storages",           # <-- REQUIRED for S3 media

    # Local
    "placement",
]

# --------------------------------------------------------------------------
# Middleware
# --------------------------------------------------------------------------
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# --------------------------------------------------------------------------
# URLs / WSGI
# --------------------------------------------------------------------------
ROOT_URLCONF = "placement_portal.urls"
WSGI_APPLICATION = "placement_portal.wsgi.application"

# --------------------------------------------------------------------------
# Templates
# --------------------------------------------------------------------------
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [
            BASE_DIR / "templates",
            BASE_DIR / "frontend" / "build",
            BASE_DIR / "placement_portal" / "templates",
        ],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# --------------------------------------------------------------------------
# Database (SQLite by default)
# --------------------------------------------------------------------------
# --------------------------------------------------------------------------
# Database (PostgreSQL via DATABASE_URL; falls back to sqlite if missing)
# --------------------------------------------------------------------------
import dj_database_url

DATABASES = {
    "default": dj_database_url.config(
        default=env("DATABASE_URL"),   # reads from .env
        conn_max_age=600,
        ssl_require=False,             # set True for cloud DBs that need SSL
    )
}

# Fallback (optional) if DATABASE_URL is not set:
# if not DATABASES["default"]:
#     DATABASES = {
#         "default": {
#             "ENGINE": "django.db.backends.sqlite3",
#             "NAME": BASE_DIR / "db.sqlite3",
#         }
#     }


# --------------------------------------------------------------------------
# Password validation
# --------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# --------------------------------------------------------------------------
# I18N
# --------------------------------------------------------------------------
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# --------------------------------------------------------------------------
# Static & Media
#   - STATIC via WhiteNoise on disk
#   - MEDIA in S3 via django-storages
# --------------------------------------------------------------------------
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

_react_static = BASE_DIR / "frontend" / "build" / "static"
STATICFILES_DIRS = [_react_static] if _react_static.exists() else []

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"   # not used for new uploads now

STORAGES = {
    # MEDIA -> S3
    "default": {
        "BACKEND": "placement_portal.storage_backends.MediaRootS3Boto3Storage",
    },
    # STATIC -> WhiteNoise
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
APPEND_SLASH = True

# --------------------------------------------------------------------------
# S3 (MEDIA) configuration
# --------------------------------------------------------------------------
AWS_ACCESS_KEY_ID = env("AWS_ACCESS_KEY_ID")
AWS_SECRET_ACCESS_KEY = env("AWS_SECRET_ACCESS_KEY")

# Accept multiple env var names for bucket & region
AWS_STORAGE_BUCKET_NAME = (
    env("AWS_STORAGE_BUCKET_NAME")
    or env("S3_BUCKET")                           # fallback
)
AWS_S3_REGION_NAME = (
    env("AWS_S3_REGION_NAME")
    or env("AWS_REGION")
    or "ap-south-1"
)

# Keep media private (signed URLs)
AWS_QUERYSTRING_AUTH = (str(env("AWS_QUERYSTRING_AUTH", "true")).lower() == "true")

# Strong defaults + consistent regional endpoint/signature
AWS_S3_FILE_OVERWRITE = False
AWS_DEFAULT_ACL = None
AWS_S3_SIGNATURE_VERSION = "s3v4"
AWS_S3_ADDRESSING_STYLE = "virtual"  # bucket.s3.<region>.amazonaws.com
AWS_S3_ENDPOINT_URL = f"https://s3.{AWS_S3_REGION_NAME}.amazonaws.com"
AWS_S3_OBJECT_PARAMETERS = {
    "CacheControl": "max-age=86400",
    # default inline display (you can change to 'attachment' if preferred)
    # "ResponseContentDisposition": "inline",
    'ContentDisposition': 'attachment',  
}

# Virtual folder root (prefix) inside the bucket (e.g., uploads/dev)
S3_BASE_PREFIX = env("S3_BASE_PREFIX", "uploads/dev")

# --------------------------------------------------------------------------
# DRF / JWT
# --------------------------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=180),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# --------------------------------------------------------------------------
# CORS (frontend dev on :3000)
# --------------------------------------------------------------------------
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
CORS_ALLOW_CREDENTIALS = True

# --------------------------------------------------------------------------
# Email (Resend / Console / SMTP)
# --------------------------------------------------------------------------
EMAIL_MODE = (env("EMAIL_MODE", "resend") or "resend").lower()
EMAIL_HOST_USER = env("EMAIL_HOST_USER", "placement@iiclakshya.com")
DEFAULT_FROM_EMAIL = f"IIC Lakshya <{EMAIL_HOST_USER}>"
SERVER_EMAIL = EMAIL_HOST_USER

RESEND_API_KEY = env("RESEND_API_KEY")
RESEND_FROM = env("RESEND_FROM", "placement@iiclakshya.com")

if EMAIL_MODE == "console":
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
elif EMAIL_MODE == "resend":
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
else:
    EMAIL_BACKEND = "placement.email_backend.CorpSMTPEmailBackend"
    EMAIL_HOST = "smtp.gmail.com"
    EMAIL_PORT = int(env("EMAIL_PORT", "465"))
    EMAIL_USE_SSL = (EMAIL_PORT == 465)
    EMAIL_USE_TLS = (EMAIL_PORT == 587)
    EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD")
    SMTP_CA_BUNDLE = BASE_DIR / "placement_portal" / "certs" / "corp_root.pem"
    SMTP_VERIFY = (str(env("SMTP_VERIFY", "true")).lower() == "true")
    if not EMAIL_HOST_PASSWORD:
        from django.core.exceptions import ImproperlyConfigured
        raise ImproperlyConfigured("EMAIL_HOST_PASSWORD is not set. Put your Google App Password in .env")
