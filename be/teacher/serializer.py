"""Teacher serializers.

Three read shapes, and the differences are about privacy rather than payload
size. A teacher sees their own phone and every document's status. A school sees
the professional record and the verification ticks, and **never the phone or
email** — the firm's whole business is being the channel, and a serializer that
leaks contact details is the firm being cut out of its own placement. Staff see
everything including `internal_note`.
"""

from rest_framework import serializers

from app import links, taxonomy, uploads
from teacher.models import TeacherDocument, TeacherExperience, TeacherProfile


class TeacherDocumentReadSerializer(serializers.ModelSerializer):
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    verified_by_name = serializers.CharField(source="verified_by.name", read_only=True, default="")
    file = serializers.SerializerMethodField()

    class Meta:
        model = TeacherDocument
        fields = (
            "id", "kind", "kind_label", "title", "file", "status", "status_label",
            "note", "verified_by_name", "verified_at", "uploaded_at",
        )

    def get_file(self, obj):
        return obj.file.url if obj.file else ""


class TeacherDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeacherDocument
        fields = ("kind", "title", "file")

    def validate_kind(self, value):
        known = {code for code, _ in taxonomy.DOCUMENT_CHOICES}
        if value not in known:
            raise serializers.ValidationError("Not a document type we accept.")
        return value

    def validate(self, attrs):
        """The per-kind rules — a marksheet's 2 MB, a signature's image.

        Here and not on the field, because a field validator is handed the file
        with no idea which kind it was uploaded as, and the limit is a property
        of the pairing. See `app.taxonomy.document_limit`.
        """
        import os

        kind = attrs.get("kind") or getattr(self.instance, "kind", "")
        upload = attrs.get("file")
        if upload is None or not kind:
            return attrs

        limit = taxonomy.document_limit(kind)
        size = getattr(upload, "size", 0) or 0
        if size > limit:
            label = dict(taxonomy.DOCUMENT_CHOICES).get(kind, "That file")
            raise serializers.ValidationError({
                "file": (
                    f"{label} must be {limit // taxonomy.MB} MB or smaller. "
                    f"Yours is {max(1, size // taxonomy.MB)} MB — try a clearer scan "
                    f"rather than a photograph."
                ),
            })

        if kind in taxonomy.IMAGE_ONLY_DOCUMENTS:
            extension = os.path.splitext(getattr(upload, "name", "") or "")[1].lower()
            if extension not in uploads.SIGNATURE_EXTENSIONS:
                raise serializers.ValidationError({
                    "file": "Upload this as an image — JPG, PNG or WebP, not a PDF.",
                })
        return attrs


class TeacherExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeacherExperience
        exclude = ("teacher",)
        read_only_fields = ("id",)


class TeacherExperienceReadSerializer(serializers.ModelSerializer):
    post_label = serializers.CharField(source="get_post_display", read_only=True)
    board_label = serializers.CharField(source="get_board_display", read_only=True)

    class Meta:
        model = TeacherExperience
        fields = (
            "id", "institution", "post", "post_label", "subject", "city",
            "board", "board_label", "started_on", "ended_on", "is_current", "salary_lpa",
        )


class TeacherProfileSerializer(serializers.ModelSerializer):
    """The write side — what a teacher may set about themselves.

    `verification`, `police_verified` and `internal_note` are excluded, not
    read-only-listed: a field a teacher can send and we silently drop is a field
    somebody will one day make writable by accident. "Verified" is what a school
    is paying for and it is never a claim a signup form can make.
    """

    youtube_url = serializers.CharField(
        required=False, allow_blank=True, write_only=True,
        help_text="Paste any YouTube link. Only the video id is stored.",
    )
    # Declared, against the model default, because of a DRF trap that costs a
    # teacher every search result they would ever have appeared in.
    #
    # `BooleanField.get_value` treats an ABSENT key in an HTML form as `False`
    # rather than "not supplied" — correct for an unchecked checkbox, and the
    # reason a signup posted as multipart (which is what the app does when it
    # sends a CV alongside the profile) silently set `is_open_to_work=False`.
    # The model's `default=True` never ran, because the field was supplied.
    #
    # The teacher then does not appear in `SchoolTeacherSearch`, which filters
    # on exactly this, and nothing anywhere says why. An explicit default is
    # what makes "absent" mean the model default again.
    #
    # The other booleans here are all default-False, so the same trap is
    # harmless for them; this is the one where False is the wrong answer.
    is_open_to_work = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = TeacherProfile
        exclude = (
            "user", "verification", "police_verified", "internal_note",
            # Written by `teacher.cv_pdf`, never by the teacher. A generated CV
            # a teacher could POST is a generated CV that proves nothing.
            "generated_cv", "generated_cv_at",
            # Its own endpoint — a deferral is an act, like consent, not a
            # field any form that happens to include it may toggle.
            "deferred_documents",
            # Set from `youtube_url` below, so there is one way in and it is
            # the one that validates.
            "youtube_video_id",
        )
        read_only_fields = ("id", "experience_band", "created_at", "updated_at")

    def validate_youtube_url(self, value):
        text = (value or "").strip()
        if not text:
            return ""
        video_id = links.youtube_id(text)
        if not video_id:
            raise serializers.ValidationError(
                "That does not look like a YouTube link. Copy it from the Share button."
            )
        return video_id

    def update(self, instance, validated_data):
        if "youtube_url" in validated_data:
            instance.youtube_video_id = validated_data.pop("youtube_url")
        return super().update(instance, validated_data)

    def create(self, validated_data):
        video_id = validated_data.pop("youtube_url", "")
        instance = super().create(validated_data)
        if video_id:
            instance.youtube_video_id = video_id
            instance.save(update_fields=["youtube_video_id", "updated_at"])
        return instance

    def validate_subjects(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Expected a list of subjects.")
        if len(value) > 6:
            raise serializers.ValidationError(
                "Six subjects at most — a profile that claims everything matches nothing."
            )
        return value

    def validate_qualifications(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Expected a list.")
        known = {code for code, _ in taxonomy.QUALIFICATION_CHOICES}
        unknown = [v for v in value if v not in known]
        if unknown:
            raise serializers.ValidationError(f"Not a qualification we know: {', '.join(unknown)}.")
        return value


class TeacherSelfSerializer(serializers.ModelSerializer):
    """What a teacher sees of their own profile — including the dashboard's
    "ninety percent done" and exactly which document is missing."""

    name = serializers.CharField(source="user.name", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True, default="")
    image = serializers.SerializerMethodField()
    post_label = serializers.CharField(source="get_post_display", read_only=True)
    designation_label = serializers.CharField(source="get_designation_display", read_only=True)
    medium_label = serializers.CharField(source="get_medium_display", read_only=True)
    experience_label = serializers.CharField(source="get_experience_band_display", read_only=True)
    completeness = serializers.IntegerField(read_only=True)
    missing_documents = serializers.ListField(read_only=True)
    documents = TeacherDocumentReadSerializer(many=True, read_only=True)
    experience = TeacherExperienceReadSerializer(many=True, read_only=True)
    cv = serializers.SerializerMethodField()
    intro_video = serializers.SerializerMethodField()
    # The id is what is stored; these three are what a client actually renders,
    # derived here so no frontend has to know YouTube's URL shapes.
    youtube_url = serializers.SerializerMethodField()
    youtube_embed_url = serializers.SerializerMethodField()
    youtube_thumbnail = serializers.SerializerMethodField()
    generated_cv = serializers.SerializerMethodField()
    deferred_documents = serializers.ListField(read_only=True)

    class Meta:
        model = TeacherProfile
        fields = (
            "id", "name", "phone", "email", "image",
            "post", "post_label", "subjects", "qualifications", "highest_qualification",
            "experience_band", "experience_label", "experience_years",
            "city", "state", "preferred_cities", "willing_to_relocate",
            "expected_salary_lpa", "available_from", "notice_period_days",
            "headline", "about", "languages", "cv",
            "verification", "police_verified", "is_open_to_work",
            # Designation is the title; `post` above is the band the board
            # filters on. Both, because both are asked.
            "designation", "designation_label", "teaching_preferences",
            "medium", "medium_label", "exams", "classes_taught",
            "address", "pincode", "state_ref", "district_ref", "block_ref",
            "latitude", "longitude", "open_to_all_india",
            "open_to_residential", "accommodation_preference", "food_preference",
            "is_hidden",
            "intro_video", "youtube_video_id", "youtube_url", "youtube_embed_url",
            "youtube_thumbnail", "generated_cv", "generated_cv_at",
            "deferred_documents",
            "completeness", "missing_documents", "documents", "experience",
            "created_at",
        )

    def get_image(self, obj):
        return obj.user.image.url if obj.user.image else ""

    def get_cv(self, obj):
        return obj.cv.url if obj.cv else ""

    def get_intro_video(self, obj):
        return obj.intro_video.url if obj.intro_video else ""

    def get_generated_cv(self, obj):
        return obj.generated_cv.url if obj.generated_cv else ""

    def get_youtube_url(self, obj):
        return links.watch_url(obj.youtube_video_id)

    def get_youtube_embed_url(self, obj):
        return links.embed_url(obj.youtube_video_id)

    def get_youtube_thumbnail(self, obj):
        return links.thumbnail_url(obj.youtube_video_id)


class TeacherCardSerializer(serializers.ModelSerializer):
    """What a SCHOOL sees on an applicant card.

    No phone, no email, no CV URL. A school that wants to speak to a teacher does
    it through the firm — that is the product. The CV is served by a gated
    download endpoint that records who fetched it, not by a URL in a list.
    """

    name = serializers.CharField(source="user.name", read_only=True)
    # Who an interest is addressed to. `id` is the profile's; the connect
    # endpoints resolve a User.
    user_id = serializers.CharField(source="user.id", read_only=True)
    image = serializers.SerializerMethodField()
    post_label = serializers.CharField(source="get_post_display", read_only=True)
    experience_label = serializers.CharField(source="get_experience_band_display", read_only=True)
    designation_label = serializers.CharField(source="get_designation_display", read_only=True)
    medium_label = serializers.CharField(source="get_medium_display", read_only=True)
    documents_verified = serializers.SerializerMethodField()
    # The introduction video rides on the card deliberately. It is the teacher
    # presenting themselves, which is the opposite of contact information —
    # withholding it would defeat the point of asking them to record one.
    intro_video = serializers.SerializerMethodField()
    youtube_embed_url = serializers.SerializerMethodField()
    youtube_thumbnail = serializers.SerializerMethodField()

    class Meta:
        model = TeacherProfile
        fields = (
            "id", "user_id", "name", "image", "post", "post_label", "subjects",
            "qualifications", "highest_qualification", "experience_band",
            "experience_label", "experience_years", "city", "headline", "about",
            "verification", "police_verified", "documents_verified",

            # The professional answers a principal needs to shortlist. Added
            # with the fuller profile; without them a teacher could fill in a
            # designation and a medium and no school would ever see either.
            "designation", "designation_label", "medium", "medium_label",
            "exams", "classes_taught", "teaching_preferences",
            "open_to_all_india", "open_to_residential",
            "accommodation_preference", "food_preference",
            # District, so a school can filter by area. Deliberately NOT
            # `address`, `pincode`, `latitude` or `longitude`: a principal
            # decides on an applicant from their qualifications and their
            # district, and none of that decision needs a home address.
            "district_ref", "state_ref",
            "intro_video", "youtube_embed_url", "youtube_thumbnail",
        )

    def get_image(self, obj):
        return obj.user.image.url if obj.user.image else ""

    def get_intro_video(self, obj):
        return obj.intro_video.url if obj.intro_video else ""

    def get_youtube_embed_url(self, obj):
        return links.embed_url(obj.youtube_video_id)

    def get_youtube_thumbnail(self, obj):
        return links.thumbnail_url(obj.youtube_video_id)

    def get_documents_verified(self, obj):
        """The ticks on the card — kind → verified. Built from a prefetch when
        the caller set one up, so a list of twenty applicants stays two
        queries."""
        return {
            document.kind: document.status == taxonomy.VERIFICATION_VERIFIED
            for document in obj.documents.all()
        }


class TeacherUnlockedSerializer(TeacherCardSerializer):
    """What a VERIFIED, SUBSCRIBED institution sees — items 11 and 12.

    The card plus the three things the card exists to withhold: the phone, the
    email, and a link to the generated CV. It is only ever returned after
    `payments.access.may_see_teacher_contact` has said yes, and the view that
    returns it writes a `CvDownload` row — the firm's whole business is being
    the channel, so the one route around it is a route that is logged.

    A subclass of the card and not of the self serializer, on purpose: starting
    from the teacher's own shape would inherit `internal_note`-adjacent fields
    and `is_hidden`, and the next person to add a field to that tuple would
    leak it here without ever reading this file.
    """

    phone = serializers.CharField(source="user.phone", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True, default="")
    experience = TeacherExperienceReadSerializer(many=True, read_only=True)
    documents = TeacherDocumentReadSerializer(many=True, read_only=True)

    class Meta(TeacherCardSerializer.Meta):
        fields = TeacherCardSerializer.Meta.fields + (
            "phone", "email", "experience", "documents",
            "expected_salary_lpa", "notice_period_days", "available_from",
            "languages", "preferred_cities", "willing_to_relocate",
            "pincode", "block_ref",
        )


class TeacherPanelSerializer(TeacherSelfSerializer):
    """Staff. Everything, plus the office's own notes and how many times this
    teacher has been put forward."""

    applications_count = serializers.IntegerField(read_only=True)
    placed_count = serializers.IntegerField(read_only=True)

    class Meta(TeacherSelfSerializer.Meta):
        fields = TeacherSelfSerializer.Meta.fields + (
            "internal_note", "applications_count", "placed_count",
        )
