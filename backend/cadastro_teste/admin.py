
from django.contrib import admin

from .models import (
    Diocese,
    MemberProfile,
    Regional,
    Subregion,
    TLCUnit,
)


@admin.register(Regional)
class RegionalAdmin(admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(Subregion)
class SubregionAdmin(admin.ModelAdmin):
    list_display = ("name", "regional")
    list_filter = ("regional",)
    search_fields = ("name", "regional__name")


@admin.register(Diocese)
class DioceseAdmin(admin.ModelAdmin):
    list_display = ("name", "subregion")
    list_filter = ("subregion__regional", "subregion")
    search_fields = ("name", "subregion__name")


@admin.register(TLCUnit)
class TLCUnitAdmin(admin.ModelAdmin):
    list_display = ("name", "diocese")
    list_filter = ("diocese__subregion", "diocese")
    search_fields = ("name", "diocese__name")


@admin.register(MemberProfile)
class MemberProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "phone", "tlc", "created_at")
    list_filter = ("tlc__diocese__subregion__regional",)
    search_fields = ("full_name", "phone", "user__email")
