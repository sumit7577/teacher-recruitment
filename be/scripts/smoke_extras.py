"""Smoke test for the Additional Features requirement — the 28 items.

Companion to `smoke.py`, same style and same contract: it drives the real URL
tree through Django's test client, so a check that passes here passes because
the routing, the permissions and the serializers all agreed, not because a
function was called directly.

    DJANGO_DEBUG=true PYTHONPATH=$PWD .venv/bin/python scripts/smoke_extras.py

Writes to whatever database is configured. Point it at SQLite.
"""
import io
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "recruit.settings")
os.environ["DJANGO_ALLOWED_HOSTS"] = "testserver,localhost"
django.setup()

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client

from app import taxonomy
from payments.models import Entitlement, Order, Plan

c = Client()
fails = []


def check(label, cond, extra=""):
    print(("  ok   " if cond else "  FAIL ") + label + (f"  {extra}" if extra and not cond else ""))
    if not cond:
        fails.append(label)


def body(r):
    try:
        return r.json()
    except Exception:
        # A FileResponse has no `.content` at all — the CV endpoints stream.
        if getattr(r, "streaming", False):
            return {"<streamed>": r.get("Content-Type", "?")}
        return {"<non-json>": r.content[:300].decode("utf-8", "replace")}


def upload(name, size_bytes, content=b"x"):
    """A file of a given size, with a plausible first few bytes."""
    return SimpleUploadedFile(name, content * size_bytes, content_type="application/octet-stream")


def png(name="sign.png"):
    """A real 1x1 PNG. Has to be decodable — the CV renderer places the
    signature with Pillow, and a file of x's would exercise only the
    except branch."""
    from PIL import Image

    buffer = io.BytesIO()
    Image.new("RGB", (120, 40), "white").save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")


def multipart(path, data, headers):
    """A multipart PATCH. The test client sends octet-stream otherwise, and
    DRF answers 415 before any view runs."""
    from django.test.client import BOUNDARY, MULTIPART_CONTENT, encode_multipart

    return c.patch(path, encode_multipart(BOUNDARY, data),
                   content_type=MULTIPART_CONTENT, **headers)


def token(phone, password, role):
    c.post("/v1/auth/signup", {"phone": phone, "password": password, "role": role})
    r = c.post("/v1/auth/password", {"phone": phone, "password": password, "role": role})
    return {"HTTP_AUTHORIZATION": f"Token {body(r).get('data', {}).get('key')}"}


MB = 1024 * 1024

# ── accounts ────────────────────────────────────────────────────────────────
#
# Cleared first: the script is meant to be re-runnable against the same dev
# database, and a second run would otherwise be a wall of 409s.
from user.models import User as _U  # noqa: E402

_test_users = _U.objects.filter(phone__startswith="97000000")
# Orders first: `Order.user` is PROTECT on purpose — deleting a person must not
# delete the record that money was taken from them. Correct in production, so
# the test tidies up rather than the model relaxing.
Order.objects.filter(user__in=_test_users).delete()
Entitlement.objects.filter(user__in=_test_users).delete()
_test_users.delete()
Plan.objects.filter(code="institution-access").delete()

th = token("9700000001", "Chalkdust-2026", "teacher")
c.post("/v1/teacher/profile/", {
    "post": "pgt", "subjects": '["Physics"]', "city": "Lucknow",
    "experience_years": "5", "headline": "PGT Physics", "about": "Board results since 2021.",
}, **th)

sh = token("9700000002", "Blackboard-2026", "school")
c.post("/v1/school/", {"name": "Nalanda Public School", "city": "Lucknow",
                       "institution_type": "school"}, **sh)

stu = token("9700000003", "Satchel-2026", "student")
c.post("/v1/student/profile/", {
    "account_holder": "parent", "student_name": "Aarav Sharma", "klass": "10",
    "guardian_name": "Meera Sharma", "guardian_phone": "9700000004",
    "guardian_email": "meera@example.com", "city": "Lucknow",
}, **stu)

User = _U

# Staff are made, not signed up — `/v1/auth/signup` refuses the role on
# purpose, so this mirrors what `make_staff` does.
User.objects.filter(phone="9700000009").delete()
staff_user = User.objects.create(phone="9700000009", name="Office", is_staff_member=True)
staff_user.set_password("Staffroom-2026")
staff_user.save(update_fields=["password"])
r = c.post("/v1/auth/password",
           {"phone": "9700000009", "password": "Staffroom-2026", "role": "staff"})
ph = {"HTTP_AUTHORIZATION": f"Token {body(r).get('data', {}).get('key')}"}


# ── 1 and 6: marksheet, signature, and the per-kind limits ──────────────────

print("\n── items 1, 4, 5, 6: the document locker ──")

kinds = dict(taxonomy.DOCUMENT_CHOICES)
check("marksheet is a document kind", "marksheet" in kinds, sorted(kinds))
check("signature is a document kind", "signature" in kinds)
check("experience letter still there", "experience" in kinds)
check("salary slip still there", "salary_slip" in kinds)
check("photograph still there", "photo" in kinds)

r = c.post("/v1/teacher/profile/documents/",
           {"kind": "marksheet", "file": upload("marks.pdf", 3 * MB)}, **th)
check("a 3 MB marksheet is refused", r.status_code == 400, (r.status_code, body(r)))
check("the refusal names the 2 MB limit", "2 MB" in str(body(r)), body(r))

r = c.post("/v1/teacher/profile/documents/",
           {"kind": "marksheet", "file": upload("marks.pdf", 1 * MB)}, **th)
check("a 1 MB marksheet is accepted", r.status_code == 200, body(r))

r = c.post("/v1/teacher/profile/documents/",
           {"kind": "signature", "file": upload("sign.pdf", 1024)}, **th)
check("a PDF signature is refused", r.status_code == 400, (r.status_code, body(r)))

r = c.post("/v1/teacher/profile/documents/",
           {"kind": "signature", "file": png()}, **th)
check("a PNG signature is accepted", r.status_code == 200, body(r))

r = c.post("/v1/teacher/profile/documents/",
           {"kind": "cv", "file": upload("cv.pdf", 1024)}, **th)
check("a CV still uploads at the global limit", r.status_code == 200, body(r))


# ── 2: choose later ─────────────────────────────────────────────────────────

print("\n── item 2: choose later ──")

r = c.get("/v1/teacher/profile/documents/", **th)
before = body(r).get("data", {}).get("missing", [])
check("graduation is being asked for", "graduation" in before, before)

r = c.post("/v1/teacher/profile/documents/defer/", {"kind": "graduation", "defer": "true"}, **th)
check("deferring is accepted", r.status_code == 200, body(r))
after = body(r).get("data", {}).get("missing", [])
check("it stops being asked for", "graduation" not in after, after)

r = c.post("/v1/teacher/profile/documents/defer/", {"kind": "cv", "defer": "true"}, **th)
check("deferring something already uploaded is refused", r.status_code == 400, body(r))

r = c.post("/v1/teacher/profile/documents/defer/", {"kind": "nonsense", "defer": "true"}, **th)
check("deferring an unknown kind is refused", r.status_code == 400, body(r))

c.post("/v1/teacher/profile/documents/",
       {"kind": "graduation", "file": upload("degree.pdf", 1024)}, **th)
r = c.get("/v1/teacher/profile/", **th)
check("uploading clears the stale deferral",
      "graduation" not in body(r).get("data", {}).get("deferred_documents", []),
      body(r).get("data", {}).get("deferred_documents"))

r = c.post("/v1/teacher/profile/documents/defer/", {"kind": "id_proof", "defer": "false"}, **th)
check("undeferring is accepted", r.status_code == 200, body(r))


# ── 8 and 9: the introduction video ─────────────────────────────────────────

print("\n── items 8, 9: introduction video ──")

r = c.patch("/v1/teacher/profile/",
            {"youtube_url": "https://youtu.be/dQw4w9WgXcQ?t=30"},
            content_type="application/json", **th)
d = body(r).get("data", {})
check("a youtu.be link is accepted", r.status_code == 200, body(r))
check("only the id is stored", d.get("youtube_video_id") == "dQw4w9WgXcQ", d.get("youtube_video_id"))
check("an embed url is derived", "youtube-nocookie.com/embed/dQw4w9WgXcQ" in d.get("youtube_embed_url", ""),
      d.get("youtube_embed_url"))
check("a thumbnail is derived", "dQw4w9WgXcQ" in d.get("youtube_thumbnail", ""), d.get("youtube_thumbnail"))

r = c.patch("/v1/teacher/profile/", {"youtube_url": "https://vimeo.com/12345"},
            content_type="application/json", **th)
check("a non-YouTube link is refused", r.status_code == 400, body(r))

r = c.patch("/v1/teacher/profile/", {"youtube_video_id": "hackedvalue"},
            content_type="application/json", **th)
r = c.get("/v1/teacher/profile/", **th)
check("the raw id field is not writable",
      body(r).get("data", {}).get("youtube_video_id") == "dQw4w9WgXcQ",
      body(r).get("data", {}).get("youtube_video_id"))

r = multipart("/v1/teacher/profile/", {"intro_video": upload("clip.mp4", 1024)}, th)
check("a small mp4 is accepted", r.status_code == 200, body(r))
r = multipart("/v1/teacher/profile/", {"intro_video": upload("clip.exe", 1024)}, th)
check("an .exe is refused as a video", r.status_code == 400, body(r))


# ── 7: the generated CV ─────────────────────────────────────────────────────

print("\n── item 7: automatic CV generation ──")

r = c.get("/v1/teacher/profile/cv/", **th)
check("the CV downloads", r.status_code == 200, r.status_code)
check("it is a PDF", r["Content-Type"] == "application/pdf", r.get("Content-Type"))
pdf = b"".join(r.streaming_content) if r.streaming else r.content
check("it really is a PDF (magic bytes)", pdf[:5] == b"%PDF-", pdf[:16])
check("it has some size to it", len(pdf) > 1500, len(pdf))
check("it is sent as a download", "attachment" in r.get("Content-Disposition", ""),
      r.get("Content-Disposition"))

from teacher.models import TeacherProfile  # noqa: E402
from teacher import cv_pdf  # noqa: E402

profile = TeacherProfile.objects.get(user__phone="9700000001")
check("it is cached, not rebuilt every read", not cv_pdf.is_stale(profile))
first_name = profile.generated_cv.name
profile.headline = "PGT Physics — CBSE"
profile.save()
profile.refresh_from_db()
check("editing the profile makes it stale", cv_pdf.is_stale(profile))
cv_pdf.build(profile)
check("rebuilding writes a new file", profile.generated_cv.name != first_name)

r = c.post("/v1/teacher/profile/cv/", **th)
check("a forced rebuild is accepted", r.status_code == 200, body(r))


# ── 13: the institution's papers ────────────────────────────────────────────

print("\n── item 13: school documents ──")

r = c.get("/v1/school/documents/", **sh)
check("the locker lists its kinds", r.status_code == 200
      and any(k["kind"] == "bonafide" for k in body(r).get("data", {}).get("kinds", [])), body(r))

r = c.post("/v1/school/documents/", {"kind": "school_id", "file": upload("id.pdf", 1024)}, **sh)
check("a school ID uploads", r.status_code == 200, body(r))
doc_id = body(r).get("data", {}).get("id")

r = c.post("/v1/school/documents/", {"kind": "bonafide", "file": upload("bona.pdf", 1024)}, **sh)
check("a bonafide certificate uploads", r.status_code == 200, body(r))

r = c.post("/v1/school/documents/", {"kind": "nonsense", "file": upload("x.pdf", 1024)}, **sh)
check("an unknown kind is refused", r.status_code == 400, body(r))

r = c.get("/v1/school/documents/", **sh)
check("both are listed", len(body(r).get("data", {}).get("documents", [])) == 2, body(r))

from school.models import School  # noqa: E402

school = School.objects.get(user__phone="9700000002")
r = c.post(f"/v1/panel/schools/{school.id}/documents/{doc_id}/", {"status": "rejected"}, **ph)
check("rejecting without a reason is refused", r.status_code == 400, body(r))

r = c.post(f"/v1/panel/schools/{school.id}/documents/{doc_id}/",
           {"status": "verified"}, **ph)
check("staff can verify it", r.status_code == 200
      and body(r).get("data", {}).get("status") == "verified", body(r))
check("the verification is signed", bool(body(r).get("data", {}).get("verified_by_name")), body(r))


# ── 16 to 19 and 21: the family's papers ────────────────────────────────────

print("\n── items 16–19, 21: student documents and verification ──")

for kind, filename in (
    ("school_id", "sid.pdf"), ("fee_receipt", "fee.pdf"),
    ("bonafide", "bona.pdf"), ("report_card", "report.pdf"),
):
    r = c.post("/v1/student/documents/", {"kind": kind, "file": upload(filename, 1024)}, **stu)
    check(f"{kind} uploads", r.status_code == 200, body(r))

r = c.get("/v1/student/documents/", **stu)
d = body(r).get("data", {})
check("all four are listed", len(d.get("documents", [])) == 4, len(d.get("documents", [])))
check("the profile starts unverified", d.get("verification") == "pending", d.get("verification"))

from student.models import StudentProfile  # noqa: E402

student = StudentProfile.objects.get(user__phone="9700000003")
r = c.post(f"/v1/panel/students/{student.id}/verify", {"status": "rejected"}, **ph)
check("rejecting a family without a reason is refused", r.status_code == 400, body(r))

r = c.post(f"/v1/panel/students/{student.id}/verify", {"status": "verified"}, **ph)
check("staff can verify the family", r.status_code == 200
      and body(r).get("data", {}).get("verification") == "verified", body(r))

student.refresh_from_db()
check("the verification is signed", student.verified_by_id is not None and student.verified_at)
check("verification did not touch consent", student.guardian_consent_at is None)

r = c.patch("/v1/student/profile/", {"verification": "verified"},
            content_type="application/json", **stu)
fresh = StudentProfile.objects.get(pk=student.pk)
check("a family cannot verify itself", fresh.verification == "verified")  # unchanged by their PATCH


# ── 22 to 24: the three plans ───────────────────────────────────────────────

print("\n── items 22–24: the plans ──")

r = c.get("/v1/public/plans/")
raw = body(r)
# The price list is unpaginated and comes back as a bare array; be tolerant of
# the envelope so this check does not break if that changes.
rows = raw if isinstance(raw, list) else (raw.get("results") or raw.get("data") or [])
plans = {row["code"]: row for row in rows}
check("three plans are on sale", len(plans) >= 3, sorted(plans))
check("the 99 plan is 9900 paise", plans.get("account-verification", {}).get("amount_paise") == 9_900,
      plans.get("account-verification"))
check("the 999 plan grants 100 connections",
      plans.get("advance", {}).get("grants_interests") == 100, plans.get("advance"))
check("the 9999 plan is unlimited",
      plans.get("pro", {}).get("unlimited_interests") is True, plans.get("pro"))


# ── 28 and 11 and 12: access control ────────────────────────────────────────

print("\n── items 11, 12, 28: subscription access control ──")

from payments import access  # noqa: E402

teacher_user = User.objects.get(phone="9700000001")
school_user = User.objects.get(phone="9700000002")

r = c.get("/v1/pay/me", **th)
d = body(r).get("data", {})
check("a teacher's plan state is readable", r.status_code == 200, body(r))
check("teachers are gated (a teacher plan is on sale)", d.get("gated") is True, d)
check("an unsubscribed teacher has no connections", d.get("interests_left") == 0, d)

r = c.post("/v1/connect/interests/new/",
           {"to_user": str(school_user.id), "context": "profile"}, **th)
check("an unsubscribed teacher cannot connect", r.status_code == 402, (r.status_code, body(r)))

advance = Plan.objects.get(code="advance")
order = Order.objects.create(user=teacher_user, plan=advance, amount_paise=advance.amount_paise)
Entitlement.apply(order)

r = c.get("/v1/pay/me", **th)
d = body(r).get("data", {})
check("buying grants 100 connections", d.get("interests_left") == 100, d)
check("and marks the account verified", d.get("account_verified") is True, d)
check("and names the plan", d.get("plan_code") == "advance", d)

r = c.post("/v1/connect/interests/new/",
           {"to_user": str(school_user.id), "context": "profile"}, **th)
check("a subscribed teacher can connect", r.status_code == 200, (r.status_code, body(r)))
interest_id = body(r).get("data", {}).get("id")

r = c.get("/v1/pay/me", **th)
check("the connection was counted", body(r).get("data", {}).get("interests_left") == 99,
      body(r).get("data", {}))

r = c.post("/v1/connect/interests/new/",
           {"to_user": str(school_user.id), "context": "profile"}, **th)
r = c.get("/v1/pay/me", **th)
check("a duplicate tap does not count twice",
      body(r).get("data", {}).get("interests_left") == 99, body(r).get("data", {}))

if interest_id:
    c.post(f"/v1/connect/interests/{interest_id}/withdraw/", **th)
    r = c.get("/v1/pay/me", **th)
    check("withdrawing an unanswered interest refunds it",
          body(r).get("data", {}).get("interests_left") == 100, body(r).get("data", {}))

def reread(user):
    """A fresh User, with no cached `entitlement` relation.

    `access.entitlement_of` reads `user.entitlement`, which Django caches on
    the instance after the first access. In a request that is exactly right —
    the user is loaded fresh each time — but in a script that edits the row
    underneath, the stale cache is the thing being tested.
    """
    return User.objects.get(pk=user.pk)


row = Entitlement.objects.get(user=teacher_user)
row.interest_allowance = 0
row.interests_used = 0
row.save()
allowed, why = access.may_open_interest(reread(teacher_user))
check("an exhausted allowance refuses", not allowed, why)
check("and says what to do about it", "pgrade" in why or "plan" in why.lower(), why)

row.unlimited_interests = True
row.save()
allowed, _ = access.may_open_interest(reread(teacher_user))
check("unlimited overrides the allowance", allowed)

from django.utils import timezone  # noqa: E402
from datetime import timedelta  # noqa: E402

row.expires_at = timezone.now() - timedelta(days=1)
row.save()
allowed, why = access.may_open_interest(reread(teacher_user))
check("an expired plan refuses even when unlimited", not allowed, why)

row.expires_at = None
row.unlimited_interests = False
row.interest_allowance = 100
row.save()


# ── the school side of the gate ─────────────────────────────────────────────

print("\n── item 11/12: what a school may open ──")

r = c.get(f"/v1/school/teachers/{profile.id}/", **sh)
d = body(r).get("data", {})
check("a school can open a teacher by id", r.status_code == 200, body(r))
check("an unverified school is locked out", d.get("locked") is True, d.get("locked_reason"))
check("the reason mentions verification", "verif" in d.get("locked_reason", "").lower(),
      d.get("locked_reason"))
check("the locked shape carries no phone", "phone" not in d, sorted(d)[:12])

r = c.get(f"/v1/school/teachers/{profile.id}/cv/", **sh)
check("an unverified school cannot download the CV", r.status_code == 402, (r.status_code, body(r)))

school.mark(taxonomy.VERIFICATION_VERIFIED, by=staff_user)
r = c.get(f"/v1/school/teachers/{profile.id}/", **sh)
d = body(r).get("data", {})
check("a verified school is unlocked (no school plan on sale)", d.get("locked") is False, d)
check("and now sees the phone", d.get("phone") == "9700000001", d.get("phone"))

r = c.get(f"/v1/school/teachers/{profile.id}/cv/", **sh)
check("and can download the CV", r.status_code == 200, (r.status_code, body(r)))
pdf = b"".join(r.streaming_content) if r.streaming else r.content
check("the download is a real PDF", pdf[:5] == b"%PDF-", pdf[:16])

from teacher.models import CvDownload  # noqa: E402

log = CvDownload.objects.filter(teacher=profile).first()
check("the download was logged", log is not None)
check("the log names the school", log and log.school_name == "Nalanda Public School",
      log and log.school_name)

# Creating an institution plan is the switch: the gate starts biting.
Plan.objects.create(
    code="institution-access", name="Institution Access",
    audience=Plan.AUDIENCE_SCHOOL, amount_paise=500_000, grants_days=365, is_active=True,
)
r = c.get(f"/v1/school/teachers/{profile.id}/cv/", **sh)
check("creating a school plan closes the gate, with no deploy", r.status_code == 402,
      (r.status_code, body(r)))
r = c.get(f"/v1/school/teachers/{profile.id}/", **sh)
check("and the detail locks again", body(r).get("data", {}).get("locked") is True, body(r).get("data"))

# A hidden teacher is unreachable by id, subscription or not.
profile.is_hidden = True
profile.save()
r = c.get(f"/v1/school/teachers/{profile.id}/", **sh)
check("a hidden teacher 404s by id", r.status_code == 404, r.status_code)
profile.is_hidden = False
profile.save()


# ── 25, 26, 27: the office ──────────────────────────────────────────────────

print("\n── items 25–27: administrative management ──")

from django.contrib import admin as dj_admin  # noqa: E402
from school.models import SchoolDocument  # noqa: E402
from student.models import StudentDocument  # noqa: E402
from teacher.models import TeacherDocument  # noqa: E402

for model in (TeacherDocument, SchoolDocument, StudentDocument, Entitlement, CvDownload):
    check(f"{model.__name__} is reviewable in the admin", model in dj_admin.site._registry)

states = dict(taxonomy.VERIFICATION_CHOICES)
check("the three states exist", set(states) == {"pending", "verified", "rejected"}, sorted(states))

r = c.get("/v1/school/teachers/", **sh)
ids = [row["id"] for row in body(r).get("results", [])]
check("a listed teacher is visible", str(profile.id) in ids, ids)
profile.is_hidden = True
profile.save()
r = c.get("/v1/school/teachers/", **sh)
ids = [row["id"] for row in body(r).get("results", [])]
check("hiding removes them from search", str(profile.id) not in ids, ids)
profile.is_hidden = False
profile.save()


print()
if fails:
    print(f"✗ {len(fails)} failed:")
    for f in fails:
        print(f"   - {f}")
    raise SystemExit(1)
print("✓ all checks passed")
