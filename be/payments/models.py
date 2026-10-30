"""Money — what is for sale, who bought it, and what Razorpay said about it.

Three models and a deliberate separation between them:

    `Plan`          what is for sale, editable from the admin
    `Order`         one attempt to buy one plan, by one account
    `WebhookEvent`  what Razorpay told us, recorded once

## Why `Plan` is a table and not a constant

Nobody has settled what this platform charges for. The three live candidates are
a one-time registration fee from teachers, a subscription from institutions that
want to post vacancies, and a placement fee when a hire completes. They are not
three different payment systems — they are three rows. Putting the price in code
means a deploy to change it and a developer in the room for a commercial
decision, which is the wrong shape for a question the client has not answered.

## Why the amount is on the `Order` too

A plan's price changes. An order records what was actually charged at the time
it was charged, because a receipt that reprices itself when somebody edits a plan
is not a receipt. `Order.amount_paise` is written once and never follows `Plan`.

## Paise, not rupees

Integers throughout. Razorpay's API is in paise and a float rupee is a rounding
error waiting for a reconciliation meeting. `amount_rupees` renders it for
display; nothing computes with that value.
"""

from datetime import timedelta

from django.db import models
from django.db.models.functions import Greatest
from django.utils import timezone

from app.public_id import PublicId
from user.models import User


class Plan(models.Model):
    """Something that can be bought.

    `code` is the stable handle the frontend and any future app refer to —
    rename the display `name` freely, never the code.
    """

    AUDIENCE_TEACHER = "teacher"
    AUDIENCE_SCHOOL = "school"
    AUDIENCE_CHOICES = (
        (AUDIENCE_TEACHER, "Teachers"),
        (AUDIENCE_SCHOOL, "Institutions"),
    )

    INTERVAL_ONCE = "once"
    INTERVAL_CHOICES = (
        (INTERVAL_ONCE, "One-time"),
        ("monthly", "Every month"),
        ("yearly", "Every year"),
    )

    id = PublicId(prefix="pln")
    code = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=140)
    description = models.TextField(blank=True, default="")
    audience = models.CharField(max_length=10, choices=AUDIENCE_CHOICES, db_index=True)
    interval = models.CharField(max_length=10, choices=INTERVAL_CHOICES, default=INTERVAL_ONCE)

    amount_paise = models.PositiveIntegerField(help_text="In paise. ₹499 is 49900.")

    # What buying it actually does. Left as a plain integer rather than wired to
    # a permissions system, because what it should unlock is the open commercial
    # question — this records the intent so the day it is answered the data is
    # already there. 0 = buying it grants nothing automatic.
    grants_days = models.PositiveSmallIntegerField(
        default=0, help_text="Days of access this buys. 0 for a one-off fee that unlocks nothing automatically.",
    )
    grants_vacancies = models.PositiveSmallIntegerField(
        default=0, help_text="Vacancy postings this buys, for an institution plan.",
    )

    # ── what the three named plans actually buy ─────────────────────────
    #
    # The requirement names a ₹99 verification plan, a ₹999 plan worth "up to
    # 100 interested schools" and an unlimited ₹9,999 plan. These three columns
    # are those sentences, written down. They are data and not code so the day
    # the commercial answer changes, it changes in the admin.
    #
    # An "interest" is one tap of the heart that OPENS a conversation —
    # `connect.Interest`. It is counted against the account that sent it,
    # whichever side of the marketplace that is, and a declined interest still
    # counts: the allowance pays for the approach, not for its success.
    grants_interests = models.PositiveIntegerField(
        default=0, help_text="Interests (connections) this buys. Ignored when unlimited is set.",
    )
    unlimited_interests = models.BooleanField(
        default=False, help_text="No ceiling on connections. The Pro plan.",
    )
    # The ₹99 plan. Distinct from staff having checked the documents — this
    # says the account was paid for, not that anyone verified a certificate.
    verifies_account = models.BooleanField(
        default=False, help_text="Marks the account as paid-verified. The ₹99 plan.",
    )

    is_active = models.BooleanField(default=True, db_index=True)
    order = models.PositiveSmallIntegerField(default=0, db_index=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def amount_rupees(self) -> str:
        """For display only. Never compute with this."""
        return f"{self.amount_paise / 100:,.2f}".rstrip("0").rstrip(".")

    def __str__(self) -> str:
        return f"{self.name} (₹{self.amount_rupees})"

    class Meta:
        managed = True
        db_table = "plan"
        ordering = ("order", "amount_paise")


class Entitlement(models.Model):
    """What one account has bought, collapsed into the state the gates read.

    ## Why this is not computed from `Order`

    "Has this teacher got an active plan" is asked on every interest, every
    profile view and every CV download. Deriving it each time means walking the
    order history and the plan behind each row, on the hot path, forever. This
    is that answer, written once when money arrives.

    ## Why one row per user and not one per purchase

    A second purchase should extend the first, not sit beside it and leave
    every reader to work out which of three overlapping rows wins. Renewing
    adds days to `expires_at` and allowance to the counter; the order history
    stays in `Order`, which is the audit trail and is never rewritten.
    """

    id = PublicId(prefix="ent")
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="entitlement")
    # The plan most recently applied. For display — "you are on Advance" — not
    # for deciding anything, because the numbers below have already absorbed
    # every plan that was ever applied.
    plan = models.ForeignKey(
        Plan, on_delete=models.SET_NULL, null=True, blank=True, related_name="entitlements",
    )

    # Null means "no expiry", which is what a one-off fee buys. It does NOT
    # mean expired — see `is_active`, where getting this backwards would lock
    # out every account that paid a one-time fee.
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)

    account_verified = models.BooleanField(default=False)
    interest_allowance = models.PositiveIntegerField(default=0)
    interests_used = models.PositiveIntegerField(default=0)
    unlimited_interests = models.BooleanField(default=False)
    vacancy_allowance = models.PositiveIntegerField(default=0)
    vacancies_used = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    # ── reading it ──────────────────────────────────────────────────────

    @property
    def is_active(self) -> bool:
        return self.expires_at is None or self.expires_at > timezone.now()

    @property
    def interests_left(self):
        """How many connections remain. `None` means unlimited — callers must
        test `is None` before comparing, which is why it is not -1."""
        if self.unlimited_interests:
            return None
        return max(0, self.interest_allowance - self.interests_used)

    def may_open_interest(self) -> tuple[bool, str]:
        if not self.is_active:
            return False, "Your plan has expired. Renew it to connect with anyone new."
        if self.unlimited_interests:
            return True, ""
        if self.interests_used >= self.interest_allowance:
            return False, (
                f"You have used all {self.interest_allowance} connections on your plan. "
                "Upgrade to keep going."
            )
        return True, ""

    # ── writing it ──────────────────────────────────────────────────────

    def consume_interest(self) -> None:
        """Count one connection. Never counts against an unlimited plan, so the
        counter stays meaningful if the account is later downgraded."""
        if self.unlimited_interests:
            return
        type(self).objects.filter(pk=self.pk).update(
            interests_used=models.F("interests_used") + 1,
        )

    def refund_interest(self) -> None:
        """Give one back — a withdrawal within the grace the view allows.

        `Greatest` and not a bare subtraction: the column is unsigned, and an
        allowance reduced by staff can leave `used` above it, where decrementing
        twice would underflow rather than stop at zero.
        """
        if self.unlimited_interests:
            return
        type(self).objects.filter(pk=self.pk).update(
            interests_used=Greatest(models.F("interests_used") - 1, 0),
        )

    @classmethod
    def apply(cls, order) -> "Entitlement":
        """Grant what a paid order bought. Call once per settled order.

        Additive on purpose: a renewal extends from whichever is later, now or
        the current expiry, so renewing early does not throw away the days
        already paid for.
        """
        plan = order.plan
        row, _ = cls.objects.get_or_create(user=order.user)

        if plan.grants_days:
            base = row.expires_at if (row.expires_at and row.expires_at > timezone.now()) else timezone.now()
            row.expires_at = base + timedelta(days=plan.grants_days)
        if plan.unlimited_interests:
            row.unlimited_interests = True
        elif plan.grants_interests:
            row.interest_allowance += plan.grants_interests
        if plan.grants_vacancies:
            row.vacancy_allowance += plan.grants_vacancies
        if plan.verifies_account:
            row.account_verified = True
        row.plan = plan
        row.save()
        return row

    def __str__(self) -> str:
        left = "unlimited" if self.unlimited_interests else self.interests_left
        return f"{self.user.phone} · {self.plan.name if self.plan else 'none'} · {left}"

    class Meta:
        managed = True
        db_table = "payment_entitlement"
        ordering = ("-updated_at",)


class Order(models.Model):
    """One attempt to buy one plan.

    A row is created the moment checkout opens, before any money moves, and it
    is never deleted. A failed or abandoned payment is a row in `created` or
    `failed` — that is the record of someone trying to pay and not managing it,
    which is the single most useful thing in this table when a user telephones.
    """

    STATUS_CREATED = "created"
    STATUS_PAID = "paid"
    STATUS_FAILED = "failed"
    STATUS_REFUNDED = "refunded"
    STATUS_CHOICES = (
        (STATUS_CREATED, "Awaiting payment"),
        (STATUS_PAID, "Paid"),
        (STATUS_FAILED, "Failed"),
        (STATUS_REFUNDED, "Refunded"),
    )

    id = PublicId(prefix="ord")
    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    # PROTECT, not CASCADE: deleting a plan must not delete the record of money
    # that was taken for it.
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name="orders")

    # Frozen at creation. Never follows the plan's current price.
    amount_paise = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="INR")

    razorpay_order_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    # Unique when present: one Razorpay payment settles exactly one order, and
    # the constraint is what makes a replayed webhook harmless at the database
    # level rather than only in the code that handles it.
    razorpay_payment_id = models.CharField(
        max_length=64, blank=True, null=True, unique=True, db_index=True,
    )
    method = models.CharField(max_length=20, blank=True, default="")

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_CREATED, db_index=True)
    # Razorpay's own words when a payment fails. Shown to staff, not to the
    # payer — "card declined by issuing bank" is for the person on the phone.
    failure_reason = models.CharField(max_length=300, blank=True, default="")

    # Sequential, human-quotable, assigned only when money actually arrives.
    # Numbering failed attempts would put gaps in the receipt book.
    receipt_no = models.CharField(max_length=24, blank=True, default="", db_index=True)

    refunded_paise = models.PositiveIntegerField(default=0)
    refunded_at = models.DateTimeField(null=True, blank=True)
    refunded_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="refunds_made",
    )
    refund_reason = models.CharField(max_length=300, blank=True, default="")

    notes = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def amount_rupees(self) -> str:
        return f"{self.amount_paise / 100:,.2f}".rstrip("0").rstrip(".")

    @property
    def is_refundable(self) -> bool:
        return self.status == self.STATUS_PAID and self.refunded_paise < self.amount_paise

    def mark_paid(self, payment_id: str, method: str = "") -> bool:
        """Settle this order. Returns False if it was already settled.

        **Idempotent on purpose.** Razorpay retries a webhook until it gets a
        200, and the browser's own callback may arrive first — so this runs more
        than once for a single payment, routinely, not exceptionally. The guard
        is what stops a second call issuing a second receipt number.
        """
        if self.status == self.STATUS_PAID:
            return False
        self.status = self.STATUS_PAID
        self.razorpay_payment_id = payment_id or self.razorpay_payment_id
        self.method = method or self.method
        self.paid_at = timezone.now()
        if not self.receipt_no:
            self.receipt_no = next_receipt_no()
        self.save(update_fields=[
            "status", "razorpay_payment_id", "method", "paid_at", "receipt_no", "updated_at",
        ])
        return True

    def __str__(self) -> str:
        return f"{self.receipt_no or self.id} · ₹{self.amount_rupees} · {self.status}"

    class Meta:
        managed = True
        db_table = "payment_order"
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["user", "status"])]


def next_receipt_no() -> str:
    """`JS/2026-27/00001` — financial year, then a counter inside it.

    Indian financial years run April to March, so the year part is derived from
    the month and not from `year`. The counter restarts each April, which is
    what an accountant expects to see.

    Derived by counting rather than kept in a sequence table: this runs once per
    successful payment, a handful of times a day, and a count over an indexed
    column is cheaper than a second table to keep in step. If this platform ever
    takes payments fast enough for two to collide, the fix is a database
    sequence — and `mark_paid` is the only caller, so it is one change.
    """
    now = timezone.now()
    start_year = now.year if now.month >= 4 else now.year - 1
    label = f"{start_year}-{str(start_year + 1)[-2:]}"
    count = Order.objects.filter(receipt_no__startswith=f"JS/{label}/").count()
    return f"JS/{label}/{count + 1:05d}"


class WebhookEvent(models.Model):
    """What Razorpay sent us, recorded once and only once.

    `event_id` is unique, and that constraint is the idempotency. Razorpay
    retries an event until it receives a 200, so the same `payment.captured`
    arrives repeatedly whenever a handler is slow — and a handler that credits
    an account must run for the first delivery and not the fourth.

    Unknown event kinds are stored and ignored. Returning anything other than
    200 to an event we have no handler for just makes Razorpay retry it all day.
    """

    id = PublicId(prefix="whk")
    event_id = models.CharField(max_length=80, unique=True, db_index=True)
    kind = models.CharField(max_length=60, db_index=True)
    payload = models.JSONField(default=dict, blank=True)
    handled = models.BooleanField(default=False)
    note = models.CharField(max_length=300, blank=True, default="")
    received_at = models.DateTimeField(default=timezone.now, db_index=True)

    def __str__(self) -> str:
        return f"{self.kind} · {self.event_id}"

    class Meta:
        managed = True
        db_table = "payment_webhook_event"
        ordering = ("-received_at",)
