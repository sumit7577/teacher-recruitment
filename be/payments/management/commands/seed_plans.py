"""The three plans the additional requirements name, created as data.

    .venv/bin/python manage.py seed_plans

Items 22, 23 and 24. Idempotent — run it again after a price change and the
existing rows are updated in place rather than duplicated, because `code` is
the stable handle and the display `name` is not.

## The assumption, stated plainly

The requirement says the applicable user type "must be confirmed before
development". These are seeded as **teacher** plans, because that is the only
reading under which all three sentences hold together: "up to 100 interested
schools" is a thing a teacher buys, not a thing a school buys, and ₹99 for
account verification is a candidate's fee, not an institution's.

If the client confirms otherwise, nothing here needs rewriting — change
`AUDIENCE` below, or edit the rows in the admin, and `payments.access` enforces
whatever the data says. That is why the gates read plans rather than constants.

Note that creating an INSTITUTION plan has a side effect worth knowing about
before you do it: `payments.access` only withholds teacher contact details and
CV downloads once a school plan is on sale. Until then schools see everything
they see today. That switch is deliberate — see that module's docstring.
"""

from django.core.management.base import BaseCommand

from payments.models import Plan

AUDIENCE = Plan.AUDIENCE_TEACHER

PLANS = (
    {
        "code": "account-verification",
        "name": "Account Verification",
        "description": (
            "A one-time fee to have your account verified. Our office checks "
            "the documents you have uploaded against the originals."
        ),
        "amount_paise": 9_900,
        "interval": Plan.INTERVAL_ONCE,
        "grants_days": 365,
        "grants_interests": 0,
        "unlimited_interests": False,
        "verifies_account": True,
        "order": 1,
    },
    {
        "code": "advance",
        "name": "Advance",
        "description": (
            "Connect with up to 100 schools in a year. Your profile is shown "
            "to institutions searching for your subject and area."
        ),
        "amount_paise": 99_900,
        "interval": Plan.INTERVAL_ONCE,
        "grants_days": 365,
        "grants_interests": 100,
        "unlimited_interests": False,
        "verifies_account": True,
        "order": 2,
    },
    {
        "code": "pro",
        "name": "Pro",
        "description": (
            "Unlimited connections for a year, with priority placement in "
            "institution searches."
        ),
        "amount_paise": 999_900,
        "interval": Plan.INTERVAL_ONCE,
        "grants_days": 365,
        "grants_interests": 0,
        "unlimited_interests": True,
        "verifies_account": True,
        "order": 3,
    },
)


class Command(BaseCommand):
    help = "Create or update the ₹99, ₹999 and ₹9,999 plans."

    def handle(self, *args, **options):
        for row in PLANS:
            plan, created = Plan.objects.update_or_create(
                code=row["code"],
                defaults={**row, "audience": AUDIENCE, "is_active": True},
            )
            verb = "created" if created else "updated"
            self.stdout.write(
                self.style.SUCCESS(f"  {verb}: {plan.name} — Rs. {plan.amount_rupees}")
            )
        self.stdout.write(
            f"\n{len(PLANS)} plans on sale to: {AUDIENCE}. "
            "Edit them in the admin; nothing is hard-coded."
        )
