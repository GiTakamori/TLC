
from django.conf import settings
from django.db import models


class Regional(models.Model):
    name = models.CharField(
        max_length=100,
        unique=True,
        verbose_name="Nome da regional",
    )

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["name"]
        verbose_name = "Regional"
        verbose_name_plural = "Regionais"


class Subregion(models.Model):
    name = models.CharField(
        max_length=100,
        verbose_name="Nome da sub-região",
    )
    regional = models.ForeignKey(
        Regional,
        on_delete=models.PROTECT,
        related_name="subregions",
        verbose_name="Regional",
    )

    def __str__(self):
        return f"{self.name} — {self.regional.name}"

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "regional"],
                name="unique_subregion_per_regional",
            )
        ]
        verbose_name = "Sub-região"
        verbose_name_plural = "Sub-regiões"


class Diocese(models.Model):
    name = models.CharField(
        max_length=150,
        verbose_name="Nome da diocese",
    )
    subregion = models.ForeignKey(
        Subregion,
        on_delete=models.PROTECT,
        related_name="dioceses",
        verbose_name="Sub-região",
    )

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "subregion"],
                name="unique_diocese_per_subregion",
            )
        ]
        verbose_name = "Diocese"
        verbose_name_plural = "Dioceses"


class TLCUnit(models.Model):
    name = models.CharField(
        max_length=150,
        verbose_name="Nome do TLC",
    )
    diocese = models.ForeignKey(
        Diocese,
        on_delete=models.PROTECT,
        related_name="tlcs",
        verbose_name="Diocese",
    )

    def __str__(self):
        return f"{self.name} — {self.diocese.name}"

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "diocese"],
                name="unique_tlc_per_diocese",
            )
        ]
        verbose_name = "TLC"
        verbose_name_plural = "TLCs"


class MemberProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="member_profile",
    )
    full_name = models.CharField(
        max_length=200,
        verbose_name="Nome completo",
    )
    phone = models.CharField(
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        verbose_name="Celular",
    )
    tlc = models.ForeignKey(
        TLCUnit,
        on_delete=models.PROTECT,
        related_name="members",
        null=True,
        blank=True,
        verbose_name="TLC",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Data de criação",
    )

    def __str__(self):
        return self.full_name

    class Meta:
        ordering = ["full_name"]
        verbose_name = "Perfil de membro"
        verbose_name_plural = "Perfis de membros"

