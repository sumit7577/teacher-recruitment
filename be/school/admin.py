from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline

from school.models import School, SchoolDocument


class SchoolDocumentInline(TabularInline):
    model = SchoolDocument
    extra = 0
    fields = ("kind", "title", "file", "status", "verified_by", "verified_at", "note")
    readonly_fields = ("verified_at",)


@admin.register(School)
class SchoolAdmin(ModelAdmin):
    list_display = ("name", "institution_type", "city", "board", "status", "created_at")
    list_filter = ("status", "institution_type", "board")
    search_fields = ("name", "city", "contact_person", "user__phone", "office_email")
    readonly_fields = ("id", "created_at", "updated_at", "verified_at")
    inlines = (SchoolDocumentInline,)


@admin.register(SchoolDocument)
class SchoolDocumentAdmin(ModelAdmin):
    list_display = ("school", "kind", "status", "verified_by", "verified_at", "uploaded_at")
    list_filter = ("kind", "status")
    search_fields = ("school__name", "title")
