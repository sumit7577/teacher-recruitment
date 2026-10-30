"""Who may do what, once money is involved.

Items 11, 12 and 28 of the additional requirements are one question asked three
times: what does a subscription actually unlock? Every answer lives here, so
there is one file to read when the commercial terms change and one file to
change — the same reason `connect.Interest.may_open` exists for safety checks.

## The rule that makes this safe to ship before the terms are settled

**A gate only bites once a plan for that audience is on sale.**

`Plan.objects.filter(audience=…, is_active=True)` is the switch. With no
institution plan created, schools behave exactly as they do today — nothing is
withheld, nothing breaks, no paying customer is locked out of something they
were never told they had to buy. The day the office creates an institution plan
in the admin, the gate starts enforcing, with no deploy.

That is deliberate. Enforcing a limit nobody has agreed to is how a launch goes
wrong; shipping no enforcement at all is how it never arrives. This is the
version that can wait for the answer without blocking on it.

## What an "interest" means here

One `connect.Interest` opened by this account — a teacher approaching a school
or a school approaching a teacher. Counted on the sender, counted whether or
not it is accepted, and refunded if it is withdrawn before anyone replies.
That is the reading of "up to 100 interested schools" this implements; if the
client means something else, `Entitlement.consume_interest` is the one caller
to move.
"""

from payments.models import Entitlement, Plan

ALLOWED: tuple[bool, str] = (True, "")


def audience_of(user) -> str:
    """Which side of the marketplace this account is on.

    A person can be both — a teacher who also runs a coaching centre — so the
    order matters. School first: an account with an institution is spending the
    institution's money, and that is the plan that should be checked.
    """
    if getattr(user, "school_profile", None) is not None:
        return Plan.AUDIENCE_SCHOOL
    if getattr(user, "teacher_profile", None) is not None:
        return Plan.AUDIENCE_TEACHER
    return ""


def plans_on_sale(audience: str) -> bool:
    """Whether this audience has anything to buy. The switch described above."""
    if not audience:
        return False
    return Plan.objects.filter(audience=audience, is_active=True).exists()


def entitlement_of(user):
    """The account's entitlement row, or None if it has never bought anything."""
    return getattr(user, "entitlement", None)


def is_subscribed(user) -> bool:
    row = entitlement_of(user)
    return bool(row and row.is_active)


# ── the gates ───────────────────────────────────────────────────────────────


def may_open_interest(user) -> tuple[bool, str]:
    """Item 23/24 — the connection allowance.

    Returns (allowed, reason). The reason is shown to the person, so it says
    what to do next rather than what went wrong.
    """
    audience = audience_of(user)
    if not plans_on_sale(audience):
        return ALLOWED

    row = entitlement_of(user)
    if row is None:
        return False, "Choose a plan to start connecting with people here."
    return row.may_open_interest()


def may_see_teacher_contact(user) -> tuple[bool, str]:
    """Item 11 — a school reading a teacher's phone, email and full profile.

    The institution must be verified *and* subscribed. Verification is not
    negotiable and never was: an unverified institution reading teachers' phone
    numbers is the failure mode the whole verification step exists to prevent.
    """
    school = getattr(user, "school_profile", None)
    if school is None:
        return False, "Only an institution can open a teacher's full profile."
    if school.status != "verified":
        return False, "Your institution is still being verified. We will email you when it is done."

    if not plans_on_sale(Plan.AUDIENCE_SCHOOL):
        return ALLOWED
    if not is_subscribed(user):
        return False, "Choose a plan to see full teacher profiles."
    return ALLOWED


def may_download_cv(user) -> tuple[bool, str]:
    """Item 12 — downloading the generated CV.

    The same gate as the contact details, and deliberately not a looser one: a
    CV carries the phone number and the address, so a weaker rule here would
    quietly undo the rule above.
    """
    return may_see_teacher_contact(user)


def state_for(user) -> dict:
    """What the client needs to render the account's plan state.

    One shape for every surface — the teacher dashboard, the school billing
    page and the app all read these keys, so a rule added here reaches all
    three without any of them restating it.
    """
    audience = audience_of(user)
    row = entitlement_of(user)
    gated = plans_on_sale(audience)
    return {
        "audience": audience,
        # False means nothing is withheld from this account today — the client
        # should not show a paywall it would be lying about.
        "gated": gated,
        "subscribed": bool(row and row.is_active),
        "account_verified": bool(row and row.account_verified),
        "plan_name": row.plan.name if (row and row.plan) else "",
        "plan_code": row.plan.code if (row and row.plan) else "",
        "expires_at": row.expires_at if row else None,
        "unlimited_interests": bool(row and row.unlimited_interests),
        "interests_left": row.interests_left if row else (0 if gated else None),
        "interests_used": row.interests_used if row else 0,
    }
