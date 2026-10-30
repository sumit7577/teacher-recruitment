"""The teacher's side — one profile, one CV, every certificate.

The proposal's promise is "One profile — CV, degree, B.Ed, CTET, experience
letters" and "Apply in one tap; everything goes with it". That only works if the
documents live on the TEACHER and not on the application: a teacher who applies
to four posts uploads their B.Ed certificate once, and the firm verifies it once.

So `TeacherDocument.status` is the single truth about whether a certificate has
been checked, and an application reads it. Putting a verification row on the
application instead would mean the same certificate sitting at "verified" for
one school and "pending" for the next, and staff doing the work four times.
"""

from django.db import models
from django.utils import timezone

from app import taxonomy
from app.public_id import PublicId
from location.models import NearbyQuerySet
from app.uploads import upload_to, validate_document, validate_video
from user.models import User


class TeacherQuerySet(NearbyQuerySet):
    """`.near(lat, lng, km)` on teachers, for "a tutor close to us".

    A plain manager would do for everything else here; this exists only so the
    bounding-box filter lives in one place and every caller gets the same
    cosine correction. See `location.NearbyQuerySet.near`.
    """

    def listable(self):
        """Teachers who may appear in anyone's search."""
        return self.filter(is_hidden=False)


class TeacherProfile(models.Model):
    """The role profile that makes a `User` a teacher.

    `post`, `subjects`, `qualifications` and `city` are not optional extras —
    they are, in the proposal's words, "the four things that decide which
    vacancies they will ever see". Signup asks for them and the matching query
    reads nothing else.
    """

    id = PublicId(prefix="tch")
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="teacher_profile")

    post = models.CharField(max_length=20, choices=taxonomy.POST_CHOICES, db_index=True)
    # Free text rather than a lookup table, deliberately. A school writes
    # "Physics", "Physical Science" and "Science (Physics)" for the same
    # vacancy, and a fixed list means staff either mangle the post or ask for a
    # new row. Normalised on save and matched case-insensitively; the panel
    # exposes the distinct values so the website's filter stays a real list.
    subjects = models.JSONField(default=list, blank=True)
    qualifications = models.JSONField(default=list, blank=True)
    highest_qualification = models.CharField(max_length=120, blank=True, default="")

    experience_band = models.CharField(
        max_length=10, choices=taxonomy.EXPERIENCE_CHOICES,
        default=taxonomy.EXPERIENCE_FRESHER, db_index=True,
    )
    experience_years = models.DecimalField(max_digits=4, decimal_places=1, default=0)

    city = models.CharField(max_length=80, blank=True, default="", db_index=True)
    state = models.CharField(max_length=80, blank=True, default="")
    preferred_cities = models.JSONField(default=list, blank=True)
    willing_to_relocate = models.BooleanField(default=False)

    expected_salary_lpa = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    available_from = models.DateField(null=True, blank=True)
    notice_period_days = models.PositiveSmallIntegerField(null=True, blank=True)

    headline = models.CharField(max_length=160, blank=True, default="")
    about = models.TextField(blank=True, default="")
    languages = models.JSONField(default=list, blank=True)

    cv = models.FileField(
        upload_to=upload_to("teacher", "cv"), validators=[validate_document],
        blank=True, null=True, max_length=500,
    )

    # Set by the firm, not by the teacher. "Verified" on a teacher means staff
    # have seen the originals — it is the thing a school is paying for, so it is
    # never something a signup form can claim.
    verification = models.CharField(
        max_length=12, choices=taxonomy.VERIFICATION_CHOICES,
        default=taxonomy.VERIFICATION_PENDING, db_index=True,
    )
    police_verified = models.BooleanField(default=False)
    # The office's own notes about a candidate. Never serialised to a teacher or
    # a school — see TeacherProfileReadSerializer.
    internal_note = models.TextField(blank=True, default="")

    # Whether this teacher wants to appear to schools at all. A teacher who has
    # found a job should be able to go quiet without deleting their account.
    is_open_to_work = models.BooleanField(default=True, db_index=True)

    # ── designation, medium, specialisation ─────────────────────────────
    #
    # `post` above is the band a salary is benchmarked against; this is the
    # title on the appointment letter. Both are asked because both get asked.
    # `save()` derives `post` from this, so nobody answers twice.
    designation = models.CharField(
        max_length=24, choices=taxonomy.DESIGNATION_CHOICES, blank=True, default="", db_index=True,
    )
    # Where they will work: school, coaching, home tuition — any combination.
    # Not the same question as institution type; a teacher may want school work
    # AND home tuition, which is two of these.
    teaching_preferences = models.JSONField(default=list, blank=True)
    medium = models.CharField(
        max_length=12, choices=taxonomy.MEDIUM_CHOICES, blank=True, default="",
    )
    # JEE / NEET / Olympiad / boards. A coaching institute filters hard on this.
    exams = models.JSONField(default=list, blank=True)
    # Nursery to Class 12, for school posts and for matching tuition requests.
    classes_taught = models.JSONField(default=list, blank=True)

    # ── where they are ──────────────────────────────────────────────────
    #
    # The `city`/`state` strings above stay and keep working. These are the
    # structured answer: a closed list the two sides spell the same way, which
    # is what makes "find teachers in this block" a filter and not a LIKE.
    address = models.TextField(blank=True, default="")
    pincode = models.CharField(max_length=10, blank=True, default="", db_index=True)
    state_ref = models.ForeignKey(
        "location.State", on_delete=models.SET_NULL, null=True, blank=True, related_name="teachers",
    )
    district_ref = models.ForeignKey(
        "location.District", on_delete=models.SET_NULL, null=True, blank=True, related_name="teachers",
    )
    block_ref = models.ForeignKey(
        "location.Block", on_delete=models.SET_NULL, null=True, blank=True, related_name="teachers",
    )
    # Only ever written with the teacher's permission (the browser asks). Null
    # is the normal state, and every "nearby" query excludes a null.
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    # "All India" — willing to go anywhere, so district filters should not
    # exclude them.
    open_to_all_india = models.BooleanField(default=False, db_index=True)

    # ── residential posts ───────────────────────────────────────────────
    #
    # A residential post is a different job, and these four are what decide
    # whether someone will take it. Asked symmetrically of the vacancy.
    open_to_residential = models.BooleanField(default=False, db_index=True)
    accommodation_preference = models.CharField(
        max_length=16, choices=taxonomy.ACCOMMODATION_CHOICES, blank=True, default="",
    )
    food_preference = models.CharField(
        max_length=8, choices=taxonomy.FOOD_CHOICES, blank=True, default="",
    )

    # ── visibility ──────────────────────────────────────────────────────
    #
    # "Profile hide/unhide" from the brief. Distinct from `is_open_to_work`:
    # that says "I would move for the right thing", this says "do not show me
    # to anyone at all", which is what a teacher wants while their current
    # employer might be looking.
    is_hidden = models.BooleanField(default=False, db_index=True)

    # ── introducing themselves ──────────────────────────────────────────
    #
    # A school shortlisting from twelve identical CVs is choosing on a feeling,
    # and sixty seconds of someone teaching settles it faster than another
    # paragraph about "a passion for education". Two routes because teachers
    # arrive with one or the other: a file from their phone, or a link to the
    # demo lesson already on their channel.
    intro_video = models.FileField(
        upload_to=upload_to("teacher", "video"), validators=[validate_video],
        blank=True, null=True, max_length=500,
    )
    # The eleven-character id, not the pasted URL — see `app.links`. Stored bare
    # so the watch, embed and thumbnail URLs are all derived from one column
    # and two copies of the same video compare equal.
    youtube_video_id = models.CharField(max_length=16, blank=True, default="")

    # ── "choose later" ──────────────────────────────────────────────────
    #
    # A teacher who has not got their CTET scorecard to hand should be able to
    # say so and carry on, rather than abandoning signup at the one question
    # they cannot answer. The kinds listed here stop being nagged for on the
    # dashboard; the panel still sees them as outstanding, because a deferral
    # is the teacher's intention, not a decision that the document is optional.
    deferred_documents = models.JSONField(default=list, blank=True)

    # ── the generated CV ────────────────────────────────────────────────
    #
    # Distinct from `cv` above, which is the teacher's own file. This one is
    # built from the profile by `teacher.cv_pdf`, cached here so a school
    # downloading it does not re-render, and stamped with when it was built so
    # a profile edited since can be spotted and rebuilt.
    generated_cv = models.FileField(
        upload_to=upload_to("teacher", "generated-cv"),
        blank=True, null=True, max_length=500,
    )
    generated_cv_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    objects = TeacherQuerySet.as_manager()

    # The dashboard shows "Ninety percent done, one reference to go", so the
    # number has to mean something. These are the fields that decide whether an
    # application is worth sending to a school.
    COMPLETENESS_FIELDS = (
        "post", "subjects", "qualifications", "city",
        "experience_band", "headline", "about", "cv",
    )

    @property
    def completeness(self) -> int:
        """Percent complete, 0–100. Documents count as one field of the set:
        a teacher with a CV and no certificates is further along than one with
        neither, but not finished."""
        total = len(self.COMPLETENESS_FIELDS) + 1
        done = 0
        for field in self.COMPLETENESS_FIELDS:
            value = getattr(self, field, None)
            if isinstance(value, list):
                done += 1 if value else 0
            elif value:
                done += 1
        if self.pk and self.documents.exists():
            done += 1
        return int(round(done * 100 / total))

    @property
    def missing_documents(self) -> list:
        """Which of the required documents are not uploaded yet — the teacher
        dashboard's "one reference to go" line.

        A kind the teacher has deferred is left out: they have already answered
        this question, and asking again is the nag that makes people stop
        opening the app.
        """
        if not self.pk:
            return list(taxonomy.REQUIRED_DOCUMENTS)
        held = set(self.documents.values_list("kind", flat=True))
        deferred = set(self.deferred_documents or [])
        return [
            kind for kind in taxonomy.REQUIRED_DOCUMENTS
            if kind not in held and kind not in deferred
        ]

    @property
    def outstanding_documents(self) -> list:
        """What staff see: everything required and not held, deferrals and all.

        `missing_documents` is the teacher's view and honours their "choose
        later"; this is the office's, and a deferral does not make a document
        arrive. Keeping them as two properties is what stops one of them
        quietly becoming the other.
        """
        if not self.pk:
            return list(taxonomy.REQUIRED_DOCUMENTS)
        held = set(self.documents.values_list("kind", flat=True))
        return [kind for kind in taxonomy.REQUIRED_DOCUMENTS if kind not in held]

    @property
    def has_intro_video(self) -> bool:
        return bool(self.intro_video) or bool(self.youtube_video_id)

    def save(self, *args, **kwargs):
        # Subjects are matched case-insensitively against a vacancy's subject,
        # so they are stored trimmed and title-cased once here rather than
        # lowered at every read site.
        # A deferral of a kind that has since been uploaded is stale, and a
        # stale deferral silently suppresses the reminder for a document the
        # teacher replaced. Cleared here, where both facts are to hand.
        if self.pk and isinstance(self.deferred_documents, list) and self.deferred_documents:
            held = set(self.documents.values_list("kind", flat=True))
            self.deferred_documents = [k for k in self.deferred_documents if k not in held]
        if isinstance(self.subjects, list):
            seen = {}
            for subject in self.subjects:
                cleaned = str(subject or "").strip()
                if cleaned:
                    seen.setdefault(cleaned.lower(), cleaned)
            self.subjects = list(seen.values())
        if self.experience_years is not None:
            self.experience_band = taxonomy.experience_band(self.experience_years)
        # `post` is the band the board filters on; `designation` is the title
        # the teacher calls themselves. Deriving one from the other here is
        # what stops anyone being asked the same question twice. A row with a
        # `post` and no `designation` — everything written before that field
        # existed — is left exactly as it is.
        if self.designation:
            self.post = taxonomy.post_for_designation(self.designation)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.user.name or self.user.phone} — {self.get_post_display()}"

    class Meta:
        managed = True
        db_table = "teacher_profile"
        ordering = ("-created_at",)


class TeacherDocument(models.Model):
    """One certificate, and who checked it.

    `verified_by` and `verified_at` are the audit trail the panel shows — the
    proposal promises "with who verified them", and a verification nobody signed
    is one nobody can be asked about.
    """

    id = PublicId(prefix="doc")
    teacher = models.ForeignKey(TeacherProfile, on_delete=models.CASCADE, related_name="documents")
    kind = models.CharField(max_length=24, choices=taxonomy.DOCUMENT_CHOICES, db_index=True)
    title = models.CharField(max_length=160, blank=True, default="")
    file = models.FileField(
        upload_to=upload_to("teacher", "documents"), validators=[validate_document], max_length=500,
    )

    status = models.CharField(
        max_length=12, choices=taxonomy.VERIFICATION_CHOICES,
        default=taxonomy.VERIFICATION_PENDING, db_index=True,
    )
    verified_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="documents_verified",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    # Why it was rejected. Shown to the teacher — a rejection they cannot act on
    # is a support call.
    note = models.CharField(max_length=300, blank=True, default="")

    uploaded_at = models.DateTimeField(default=timezone.now)

    def mark(self, status: str, by=None, note: str = "") -> None:
        self.status = status
        self.note = note[:300]
        self.verified_by = by
        self.verified_at = timezone.now() if status != taxonomy.VERIFICATION_PENDING else None
        self.save(update_fields=["status", "note", "verified_by", "verified_at"])

    def __str__(self) -> str:
        return f"{self.get_kind_display()} — {self.status}"

    class Meta:
        managed = True
        db_table = "teacher_document"
        ordering = ("kind", "-uploaded_at")
        constraints = [
            # One live document per kind. A teacher re-uploading their B.Ed
            # certificate replaces it rather than leaving staff to guess which
            # of three is current — "other" is exempt because it is the
            # catch-all and genuinely repeats.
            models.UniqueConstraint(
                fields=["teacher", "kind"],
                condition=~models.Q(kind="other"),
                name="uq_teacher_document_kind",
            ),
        ]


class CvDownload(models.Model):
    """Who fetched whose CV, and when.

    `TeacherCardSerializer` has always promised "a gated download endpoint that
    records who fetched it". This is the record. It exists because the firm's
    business is being the channel between a teacher and a school: the CV
    download is the one sanctioned way around that, so it is the one that has
    to be answerable when a teacher asks who has their phone number.

    Never deleted when a school is — the question "who downloaded this" must
    still have an answer after the account that did it has gone, which is why
    `school` is nullable with SET_NULL rather than a cascade.
    """

    id = PublicId(prefix="dl")
    teacher = models.ForeignKey(
        TeacherProfile, on_delete=models.CASCADE, related_name="cv_downloads",
    )
    school = models.ForeignKey(
        "school.School", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="cv_downloads",
    )
    user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="cv_downloads",
    )
    # Frozen at the moment of download. The school may rename itself or close;
    # the log still has to say who it was at the time.
    school_name = models.CharField(max_length=180, blank=True, default="")
    downloaded_at = models.DateTimeField(default=timezone.now, db_index=True)

    def __str__(self) -> str:
        return f"{self.school_name or 'someone'} → {self.teacher_id}"

    class Meta:
        managed = True
        db_table = "teacher_cv_download"
        ordering = ("-downloaded_at",)
        indexes = [models.Index(fields=["teacher", "-downloaded_at"])]


class TeacherExperience(models.Model):
    """Where they have taught. Read by a school on the applicant card, and by
    staff when they check an experience letter against what was claimed."""

    id = PublicId(prefix="exp")
    teacher = models.ForeignKey(TeacherProfile, on_delete=models.CASCADE, related_name="experience")
    institution = models.CharField(max_length=160)
    post = models.CharField(max_length=20, choices=taxonomy.POST_CHOICES, blank=True, default="")
    subject = models.CharField(max_length=80, blank=True, default="")
    city = models.CharField(max_length=80, blank=True, default="")
    board = models.CharField(max_length=20, choices=taxonomy.BOARD_CHOICES, blank=True, default="")
    started_on = models.DateField(null=True, blank=True)
    ended_on = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    salary_lpa = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)

    def __str__(self) -> str:
        return f"{self.institution} ({self.subject or self.post})"

    class Meta:
        managed = True
        db_table = "teacher_experience"
        ordering = ("-is_current", "-started_on")
