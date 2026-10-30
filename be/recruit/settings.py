"""
Django settings — teacher recruitment platform.

Architecture mirrors `allcoachingAdmin` (see CLAUDE.md §1). The one place this
file deliberately DIVERGES from it is secrets: allcoaching has its Razorpay
secret, DB password and CDN keys committed in settings.py and `DEBUG` on in
production. Those are in its git history forever and cannot be un-published by
deleting the line. This repo is handed over to a client, so every secret is read
from the environment and `DEBUG` defaults to False — a missing variable fails
loudly at boot rather than quietly shipping a default.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def env(key: str, default=None, required: bool = False):
    value = os.environ.get(key, default)
    if required and not value:
        raise RuntimeError(f"Missing required environment variable: {key}")
    return value


def env_bool(key: str, default: bool = False) -> bool:
    return str(os.environ.get(key, default)).strip().lower() in ("1", "true", "yes", "on")


def env_list(key: str, default: str = "") -> list:
    return [p.strip() for p in os.environ.get(key, default).split(",") if p.strip()]


# ── Core ────────────────────────────────────────────────────────────────────

# A generated fallback keeps `manage.py` usable on a fresh clone with no .env;
# it changes every boot, so any session or signature made with it dies with the
# process. That is the point — it can never silently become the production key.
SECRET_KEY = env("DJANGO_SECRET_KEY") or ("dev-only-" + os.urandom(16).hex())

DEBUG = env_bool("DJANGO_DEBUG", False)

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,0.0.0.0")

# Behind nginx/Cloudflare the request arrives on http; without this Django
# builds http:// absolute URLs in password/OTP mail and `request.is_secure()`
# is False, which breaks secure cookies.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = True

CSRF_TRUSTED_ORIGINS = env_list("DJANGO_CSRF_TRUSTED_ORIGINS")

INSTALLED_APPS = [
    # django-unfold restyles the admin, and it must be listed BEFORE
    # django.contrib.admin: it works by shadowing admin's own templates, and the
    # first app in this list wins a template name. Listed after, it loads and
    # changes nothing, which looks like a broken install.
    "unfold",
    "unfold.contrib.filters",
    "unfold.contrib.forms",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "django_filters",
    # Our apps. `app` owns integrations + shared plumbing; every other app owns
    # its own models/serializers/views/urls (CLAUDE.md §2).
    "app",
    "location",
    "user",
    "teacher",
    "school",
    "student",
    "connect",
    "vacancy",
    "application",
    "cms",
    "notifications",
    "payments",
    "panel",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    # Serves STATIC_ROOT under gunicorn once DEBUG is off.
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "recruit.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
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

WSGI_APPLICATION = "recruit.wsgi.application"
ASGI_APPLICATION = "recruit.asgi.application"

# ── Database ────────────────────────────────────────────────────────────────
#
# Postgres when POSTGRES_DB is set, SQLite otherwise. SQLite is for a fresh
# clone and the test suite only — `JSONField` works on both, but the
# case-insensitive lookups and the `distinct()` behaviour differ, so anything
# shipped is verified against Postgres.

if env("POSTGRES_DB"):
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env("POSTGRES_DB"),
            "USER": env("POSTGRES_USER", "postgres"),
            "PASSWORD": env("POSTGRES_PASSWORD", required=True),
            "HOST": env("POSTGRES_HOST", "127.0.0.1"),
            "PORT": env("POSTGRES_PORT", "5432"),
            "CONN_MAX_AGE": int(env("POSTGRES_CONN_MAX_AGE", "500")),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
     "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-in"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"] if (BASE_DIR / "static").exists() else []
# Uploads — CVs, certificates, logos, photographs.
#
# Two backends, chosen by whether a Bunny access key is configured:
#
#   key set     → app.bunny.BunnyStorage. Files go to the CDN, the column holds
#                 a full URL, and the application server stops being the only
#                 copy. This is production.
#   key not set → the filesystem under MEDIA_ROOT, served by the proxy. This is
#                 a fresh clone with no account, and it must keep working.
#
# The switch is one entry because nothing in any model knows where files go —
# `upload_to=` and the validators are identical either way. Files written under
# the old backend keep loading after the switch: BunnyStorage.url() recognises a
# bare path and sends it back through MEDIA_URL. No backfill, no downtime.
BUNNY_STORAGE_ZONE_NAME = env("BUNNY_STORAGE_ZONE_NAME", "")
BUNNY_STORAGE_ACCESS_KEY = env("BUNNY_STORAGE_ACCESS_KEY", "")
BUNNY_STORAGE_PUBLIC_HOST = env("BUNNY_STORAGE_PUBLIC_HOST", "")
# Region endpoint. Frankfurt (the default zone) is `storage.bunnycdn.com`;
# a Singapore zone — the right one for Indian traffic — is prefixed `sg.`.
# Getting this wrong returns a 401 that reads exactly like a bad access key.
BUNNY_STORAGE_API_HOST = env("BUNNY_STORAGE_API_HOST", "storage.bunnycdn.com")

_BUNNY_READY = bool(BUNNY_STORAGE_ACCESS_KEY and BUNNY_STORAGE_ZONE_NAME and BUNNY_STORAGE_PUBLIC_HOST)

STORAGES = {
    "default": {
        "BACKEND": "app.bunny.BunnyStorage" if _BUNNY_READY
        else "django.core.files.storage.FileSystemStorage"
    },
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# Still set even on Bunny: it is what pre-cutover files are served from, and
# BunnyStorage.url() builds their URLs with it.
MEDIA_URL = env("MEDIA_URL", "/media/")
MEDIA_ROOT = Path(env("MEDIA_ROOT", str(BASE_DIR / "media")))

# A CV is a PDF and a certificate is a photo of one. 10 MB covers both with
# room to spare, and anything larger is a scan nobody wants to download.
MAX_UPLOAD_BYTES = int(env("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))

# A teacher's introduction video is the one upload that is not a document, and
# sizing every request for it would let a 50 MB "certificate" through. Its own
# ceiling, checked by `app.uploads.validate_video`.
MAX_VIDEO_BYTES = int(env("MAX_VIDEO_BYTES", str(50 * 1024 * 1024)))

# Django refuses an oversized request body before any validator runs, so this
# has to clear the LARGER of the two or a legitimate video 400s with a message
# nobody wrote. The per-kind limits are what actually enforce the small ones.
DATA_UPLOAD_MAX_MEMORY_SIZE = max(MAX_UPLOAD_BYTES, MAX_VIDEO_BYTES)
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

# ── DRF ─────────────────────────────────────────────────────────────────────

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ("user.auth.CustomAuthentication",),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 10,
    "DEFAULT_FILTER_BACKENDS": ("django_filters.rest_framework.DjangoFilterBackend",),
    "EXCEPTION_HANDLER": "user.service.custom_exception_handler",
    "UNAUTHENTICATED_USER": None,
}

CORS_ALLOWED_ORIGINS = env_list(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
)
CORS_ALLOW_CREDENTIALS = False

# ── Integrations ────────────────────────────────────────────────────────────

# Firebase Cloud Messaging — new-vacancy and demo-class pushes to the app.
FCM_CREDENTIALS_FILE = env("FCM_CREDENTIALS_FILE", str(BASE_DIR / "secrets" / "firebase-admin.json"))

# Google sign-in (the "or Google" in the proposal). Web client id; the Android
# client verifies against the same project.
GOOGLE_OAUTH_CLIENT_IDS = env_list("GOOGLE_OAUTH_CLIENT_IDS")

# Razorpay. The key id is public — it ships in the page source of every site
# using Razorpay's checkout. The other two never leave this server.
#
# RAZORPAY_WEBHOOK_SECRET is a SEPARATE value, set when the webhook is created
# in the Razorpay dashboard. It is not the API secret, and using one where the
# other belongs rejects every genuine event while looking correct in review.
RAZORPAY_KEY_ID = env("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = env("RAZORPAY_KEY_SECRET", "")
RAZORPAY_WEBHOOK_SECRET = env("RAZORPAY_WEBHOOK_SECRET", "")

# Where enquiry forms and application alerts are emailed.
EMAIL_BACKEND = env("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
EMAIL_HOST = env("EMAIL_HOST", "")
EMAIL_PORT = int(env("EMAIL_PORT", "587"))
EMAIL_HOST_USER = env("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", True)
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", "no-reply@localhost")
# The firm's inbox — contact forms and new applications land here.
OFFICE_EMAIL = env("OFFICE_EMAIL", "")

# Public origin of the Next.js site, used in emails and push deep links.
SITE_ORIGIN = env("SITE_ORIGIN", "http://localhost:3000")

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": env("LOG_LEVEL", "INFO")},
}

# The admin's skin. Unfold is templates and static files — it owns no models and
# adds no migration, so taking it out leaves a working stock admin behind.
#
# Colours are the brand's, read off the signed-off demo: #F0682B accent on the
# #14283F deep navy. Unfold wants space-separated RGB rather than hex, because
# it composes them into Tailwind `rgb(... / <alpha>)` colour functions.
UNFOLD = {
    "SITE_TITLE": "Jeewan Sir",
    "SITE_HEADER": "Jeewan Sir",
    "SITE_SUBHEADER": "Teacher recruitment",
    "SITE_URL": "/",
    "SHOW_HISTORY": True,
    "SHOW_VIEW_ON_SITE": True,
    "COLORS": {
        "primary": {
            "50": "254 243 236",
            "100": "253 229 215",
            "200": "251 202 175",
            "300": "248 167 127",
            "400": "244 138 85",
            "500": "240 104 43",
            "600": "217 84 28",
            "700": "180 67 23",
            "800": "143 53 18",
            "900": "107 40 14",
            "950": "61 23 8",
        },
    },
    "SIDEBAR": {
        "show_search": True,
        "show_all_applications": True,
        # Grouped the way the office works rather than by Django app label,
        # which is an implementation detail nobody at the firm is paid to know.
        "navigation": [
            {
                "title": "Hiring",
                "separator": False,
                "items": [
                    {"title": "Vacancies", "link": "/admin/vacancy/vacancy/"},
                    {"title": "Applications", "link": "/admin/application/application/"},
                    {"title": "Demo classes", "link": "/admin/application/democlass/"},
                    {"title": "Offers", "link": "/admin/application/offer/"},
                ],
            },
            {
                "title": "People",
                "separator": True,
                "items": [
                    {"title": "Teachers", "link": "/admin/teacher/teacherprofile/"},
                    {"title": "Documents", "link": "/admin/teacher/teacherdocument/"},
                    {"title": "Institutions", "link": "/admin/school/school/"},
                    {"title": "Accounts", "link": "/admin/user/user/"},
                ],
            },
            {
                "title": "The website",
                "separator": True,
                "items": [
                    {"title": "Site settings", "link": "/admin/cms/sitesetting/"},
                    {"title": "Pages", "link": "/admin/cms/page/"},
                    {"title": "Services", "link": "/admin/cms/service/"},
                    {"title": "Process steps", "link": "/admin/cms/processstep/"},
                    {"title": "Testimonials", "link": "/admin/cms/testimonial/"},
                    {"title": "Team", "link": "/admin/cms/teammember/"},
                    {"title": "Enquiries", "link": "/admin/cms/enquiry/"},
                ],
            },
            {
                "title": "Notifications",
                "separator": True,
                "items": [
                    {"title": "Sent", "link": "/admin/notifications/notification/"},
                    {"title": "Campaigns", "link": "/admin/notifications/pushcampaign/"},
                    {"title": "Devices", "link": "/admin/notifications/device/"},
                ],
            },
        ],
    },
}
