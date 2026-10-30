"""The CV the platform builds, from the profile the teacher already filled in.

Item 7 of the additional requirements. A teacher has answered every question a
CV asks — post, subjects, qualifications, where they have taught and for how
long — and then is asked to upload a CV saying the same things again, usually
a Word file from 2019 with a different phone number on it. This renders the
answers instead.

The teacher's own `cv` upload stays and still wins where it exists: somebody
who has had a CV professionally laid out should not be given ours. This is the
fallback that means every profile has one.

**No ₹.** The built-in Helvetica is WinAnsi-encoded and has no rupee glyph, and
registering a TTF means shipping a font file into the Docker image and keeping
its licence straight. "Rs." renders identically everywhere, which on a document
a school prints matters more than the symbol does.
"""

from __future__ import annotations

import io
import logging

from django.core.files.base import ContentFile
from django.db.models import F
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from app import taxonomy

logger = logging.getLogger(__name__)

INK = colors.HexColor("#121820")
INK_2 = colors.HexColor("#444C58")
INK_3 = colors.HexColor("#78818E")
LINE = colors.HexColor("#DFE2E7")
ACCENT = colors.HexColor("#F0682B")

_BASE = ParagraphStyle("base", fontName="Helvetica", fontSize=9.5, leading=13.5, textColor=INK_2)
STYLES = {
    "name": ParagraphStyle("name", _BASE, fontName="Helvetica-Bold", fontSize=20, leading=23, textColor=INK),
    "role": ParagraphStyle("role", _BASE, fontSize=10.5, leading=14, textColor=ACCENT, spaceAfter=2),
    "contact": ParagraphStyle("contact", _BASE, fontSize=8.8, leading=12.5, textColor=INK_3),
    "h2": ParagraphStyle(
        "h2", _BASE, fontName="Helvetica-Bold", fontSize=8.5, leading=10,
        textColor=INK, spaceBefore=8, spaceAfter=4,
    ),
    "body": ParagraphStyle("body", _BASE, alignment=TA_JUSTIFY),
    "label": ParagraphStyle("label", _BASE, fontSize=8.5, textColor=INK_3),
    "value": ParagraphStyle("value", _BASE, fontSize=9.5, textColor=INK),
    "jobtitle": ParagraphStyle("jobtitle", _BASE, fontName="Helvetica-Bold", fontSize=10, textColor=INK),
    "jobmeta": ParagraphStyle("jobmeta", _BASE, fontSize=8.5, textColor=INK_3),
    "foot": ParagraphStyle("foot", _BASE, fontSize=7.5, leading=10, textColor=INK_3),
}


# ── reading the profile ─────────────────────────────────────────────────────


def _join(values, separator=" · ") -> str:
    return separator.join(str(v).strip() for v in values if str(v or "").strip())


def _labels(values, choices) -> str:
    """Codes rendered as the words a principal reads.

    A profile stores `["jee", "neet"]` and `["post_graduate", "bed"]`, and
    printing those on a CV is printing our database on somebody's job
    application. An unrecognised code falls back to itself rather than being
    dropped — a CV silently missing a qualification is worse than one showing
    a code nobody has mapped yet.
    """
    lookup = dict(choices)
    return ", ".join(lookup.get(v, str(v).replace("_", " ").title()) for v in (values or []) if v)


def _years(profile) -> str:
    """"9 years", from the number, falling back to the band.

    The band ("6+ yrs") is what the board filters on and is deliberately
    coarse. On a CV the real figure is both available and more use.
    """
    years = profile.experience_years
    if years:
        whole = int(years)
        if whole == years:
            return f"{whole} year" if whole == 1 else f"{whole} years"
        return f"{years:g} years"
    return profile.get_experience_band_display() if profile.experience_band else ""


def _money(value) -> str:
    if value in (None, ""):
        return ""
    try:
        amount = float(value)
    except (TypeError, ValueError):
        return ""
    return f"Rs. {amount:g} LPA"


def _span(row) -> str:
    """"Apr 2021 — present", from whichever of the two dates exist."""
    started = row.started_on.strftime("%b %Y") if row.started_on else ""
    if row.is_current:
        ended = "present"
    else:
        ended = row.ended_on.strftime("%b %Y") if row.ended_on else ""
    if started and ended:
        return f"{started} — {ended}"
    return started or ended or ""


def _image(field):
    """The bytes of a stored image, as a fresh stream, or None.

    A stream and not an `ImageReader`, because the two consumers want different
    things: `canvas.drawImage` takes an ImageReader, while `platypus.Image`
    does `os.path.splitext(filename)` on whatever it is handed and raises
    TypeError on anything that is not a path or a file object. Returning the
    lowest common form lets each wrap it as it likes.

    Wrapped in try/except because the file may be on Bunny rather than on disk,
    and a CDN that is briefly unreachable must not fail the whole render — a CV
    without a photograph is a CV; an exception is a 500.
    """
    if not field:
        return None
    try:
        with field.open("rb") as handle:
            return io.BytesIO(handle.read())
    except Exception:  # noqa: BLE001
        logger.warning("cv_pdf: could not read %s", getattr(field, "name", "?"))
        return None


def _reader(field):
    """`_image` wrapped for the canvas, which wants an ImageReader."""
    stream = _image(field)
    if stream is None:
        return None
    try:
        return ImageReader(stream)
    except Exception:  # noqa: BLE001
        logger.warning("cv_pdf: %s is not a decodable image", getattr(field, "name", "?"))
        return None


# ── the page furniture ──────────────────────────────────────────────────────


def _chrome(profile):
    """The header band and the footer, drawn on every page."""

    name = (profile.user.name or profile.user.phone or "Teacher").strip()
    photo = _reader(getattr(profile.user, "image", None))

    def draw(canvas, doc):
        canvas.saveState()
        width, height = A4

        canvas.setFillColor(colors.HexColor("#14283F"))
        canvas.rect(0, height - 32 * mm, width, 32 * mm, stroke=0, fill=1)
        canvas.setFillColor(ACCENT)
        canvas.rect(0, height - 33 * mm, width, 1 * mm, stroke=0, fill=1)

        canvas.setFillColor(colors.white)
        canvas.setFont("Helvetica-Bold", 19)
        canvas.drawString(18 * mm, height - 17 * mm, name[:46])

        canvas.setFont("Helvetica", 9.5)
        canvas.setFillColor(colors.HexColor("#C3CDD9"))
        role = _join([
            profile.get_designation_display() if profile.designation else profile.get_post_display(),
            profile.headline,
        ], " — ")
        canvas.drawString(18 * mm, height - 23 * mm, role[:88])

        canvas.setFont("Helvetica", 8.5)
        canvas.setFillColor(colors.HexColor("#A8B6C8"))
        canvas.drawString(18 * mm, height - 28.5 * mm, _join([
            profile.user.phone, profile.user.email, profile.city, profile.state,
        ])[:104])

        if photo is not None:
            try:
                canvas.drawImage(
                    photo, width - 40 * mm, height - 28 * mm, 22 * mm, 22 * mm,
                    preserveAspectRatio=True, anchor="c", mask="auto",
                )
            except Exception:  # noqa: BLE001
                pass

        canvas.setFillColor(INK_3)
        canvas.setFont("Helvetica", 7.5)
        canvas.drawString(
            18 * mm, 12 * mm,
            f"Generated from the verified profile on {timezone.localdate().strftime('%d %B %Y')}.",
        )
        canvas.drawRightString(width - 18 * mm, 12 * mm, f"Page {doc.page}")
        canvas.restoreState()

    return draw


def _section(title: str, flowable) -> KeepTogether:
    """A heading and its content, kept on one page.

    A section header stranded at the foot of page one with its table on page
    two is the single thing that makes a generated CV look generated.
    """
    rule = Table([[""]], colWidths=[174 * mm], rowHeights=[0.4])
    rule.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), LINE)]))
    return KeepTogether([Paragraph(title.upper(), STYLES["h2"]), rule, Spacer(1, 3), flowable])


def _facts(pairs) -> Table:
    rows = [
        [Paragraph(label, STYLES["label"]), Paragraph(value, STYLES["value"])]
        for label, value in pairs if value
    ]
    table = Table(rows or [[Paragraph("", STYLES["label"]), Paragraph("", STYLES["value"])]],
                  colWidths=[42 * mm, 132 * mm])
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 1.8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1.8),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
    ]))
    return table


# ── the document ────────────────────────────────────────────────────────────


def render(profile) -> bytes:
    """The CV as PDF bytes. Pure — writes nothing."""

    buffer = io.BytesIO()
    doc = BaseDocTemplate(
        buffer, pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=40 * mm, bottomMargin=18 * mm,
        title=f"{profile.user.name or 'Teacher'} — CV",
        author="Skillvam Technology",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="body")
    doc.addPageTemplates([PageTemplate(id="cv", frames=[frame], onPage=_chrome(profile))])

    story = []

    if (profile.about or "").strip():
        story.append(_section("Profile", Paragraph(profile.about.strip(), STYLES["body"])))

    post_label = profile.get_post_display() if profile.post else ""
    designation_label = profile.get_designation_display() if profile.designation else ""
    story.append(_section("Teaching", _facts([
        ("Post", post_label),
        # Suppressed when it says the same thing twice. `save()` derives the
        # post FROM the designation, so for most teachers these two rows are
        # identical and printing both reads as a template nobody checked.
        ("Designation", "" if designation_label == post_label else designation_label),
        ("Subjects", _join(profile.subjects or [], ", ")),
        ("Classes", _labels(profile.classes_taught, taxonomy.CLASS_CHOICES)),
        ("Exams", _labels(profile.exams, taxonomy.EXAM_CHOICES)),
        ("Medium", profile.get_medium_display() if profile.medium else ""),
        ("Experience", _years(profile)),
        ("Languages", _join(profile.languages or [], ", ")),
    ])))

    story.append(_section("Qualifications", _facts([
        ("Highest", profile.highest_qualification),
        ("All", _labels(profile.qualifications, taxonomy.QUALIFICATION_CHOICES)),
    ])))

    experience = list(profile.experience.all())
    if experience:
        rows = []
        for row in experience:
            rows.append([
                Paragraph(row.institution, STYLES["jobtitle"]),
                Paragraph(_span(row), STYLES["jobmeta"]),
            ])
            detail = _join([
                row.get_post_display() if row.post else "",
                row.subject,
                row.get_board_display() if row.board else "",
                row.city,
            ])
            if detail:
                rows.append([Paragraph(detail, STYLES["jobmeta"]), ""])
        table = Table(rows, colWidths=[134 * mm, 40 * mm])
        table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 1.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(_section("Experience", table))

    story.append(_section("Availability", _facts([
        ("Based in", _join([profile.city, profile.state])),
        ("Open to", _join(profile.preferred_cities or [], ", ")
            or ("Anywhere in India" if profile.open_to_all_india else "")),
        ("Relocation", "Willing to relocate" if profile.willing_to_relocate else ""),
        ("Residential post", "Open to a residential post" if profile.open_to_residential else ""),
        ("Expected salary", _money(profile.expected_salary_lpa)),
        ("Notice period", f"{profile.notice_period_days} days" if profile.notice_period_days else ""),
        ("Available from", profile.available_from.strftime("%d %B %Y") if profile.available_from else ""),
    ])))

    # Only the documents staff have actually checked. Listing an unverified
    # upload here would let the CV make a claim the platform has not stood
    # behind, which is the one thing a verified profile is for.
    verified = [
        d.get_kind_display() for d in profile.documents.all()
        if d.status == taxonomy.VERIFICATION_VERIFIED
    ]
    if verified:
        story.append(_section(
            "Verified documents",
            Paragraph(
                _join(sorted(verified), ", ")
                + ". Checked against the originals by Skillvam Technology.",
                STYLES["body"],
            ),
        ))

    signature = next(
        (d for d in profile.documents.all() if d.kind == "signature"), None,
    )
    stream = _image(signature.file) if signature else None
    if stream is not None:
        from reportlab.platypus import Image as RLImage

        try:
            story.append(Spacer(1, 8))
            picture = RLImage(stream, width=38 * mm, height=14 * mm, kind="proportional")
            picture.hAlign = "LEFT"
            story.append(KeepTogether([
                picture,
                Paragraph(
                    f"{profile.user.name or ''}".strip() or "Signature", STYLES["foot"],
                ),
            ]))
        except Exception:  # noqa: BLE001
            logger.warning("cv_pdf: signature failed to place for %s", profile.pk)

    doc.build(story)
    return buffer.getvalue()


def is_stale(profile) -> bool:
    """Whether the cached PDF is older than the profile it describes."""
    if not profile.generated_cv or not profile.generated_cv_at:
        return True
    return profile.updated_at > profile.generated_cv_at


def build(profile, force: bool = False):
    """Render and store. Returns the profile.

    Cached: a school downloading the same CV twice should not pay for two
    renders, and `updated_at` moving is the only thing that makes it stale.
    """
    if not force and not is_stale(profile):
        return profile

    content = render(profile)
    name = (profile.user.name or "teacher").strip().replace(" ", "-").lower()[:40]
    profile.generated_cv.save(f"{name}-cv.pdf", ContentFile(content), save=False)
    profile.save(update_fields=["generated_cv", "updated_at"])

    # `updated_at` is auto_now, so the save above moved it — set the stamp to
    # that exact value rather than to `now()`. A plain assignment cannot: it
    # needs another save, which moves `updated_at` again and leaves the CV
    # permanently one tick stale, rebuilding on every single download.
    type(profile).objects.filter(pk=profile.pk).update(generated_cv_at=F("updated_at"))
    profile.refresh_from_db(fields=["generated_cv_at", "updated_at"])
    return profile
