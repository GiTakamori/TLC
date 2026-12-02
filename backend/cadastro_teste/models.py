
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
    profile_image = models.ImageField(
    upload_to="profile_images/",
    null=True,
    blank=True,
    verbose_name="Foto de perfil",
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


class Category(models.Model):
    name = models.CharField(
        max_length=100,
        verbose_name="Nome da categoria",
    )
    tlc = models.ForeignKey(
        TLCUnit,
        on_delete=models.PROTECT,
        related_name="categories",
        verbose_name="TLC",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "tlc"],
                name="unique_category_per_tlc",
            )
        ]
        verbose_name = "Categoria"
        verbose_name_plural = "Categorias"



class Material(models.Model):
    MATERIAL_TYPES = [
        ("pdf", "PDF"),
        ("video", "Vídeo"),
        ("image", "Imagem"),
    ]

    CONTENT_TYPES = [
        ("material", "Material"),
        ("curso", "Curso"),
    ]

    title = models.CharField(
        max_length=200,
        verbose_name="Título",
    )
    description = models.TextField(
        blank=True,
        verbose_name="Descrição",
    )
    additional_info = models.CharField(
        max_length=255,
        blank=True,
        verbose_name="Informação adicional",
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="materials",
        verbose_name="Categoria",
    )
    file = models.FileField(
        upload_to="materiais/",
        verbose_name="Arquivo",
    )
    material_type = models.CharField(
        max_length=10,
        choices=MATERIAL_TYPES,
        verbose_name="Formato do arquivo",
    )
    kind = models.CharField(
        max_length=10,
        choices=CONTENT_TYPES,
        default="material",
        verbose_name="Tipo de conteúdo",
    )
    cover_image = models.ImageField(
        upload_to="capas_materiais/",
        blank=True,
        null=True,
        verbose_name="Imagem de capa",
    )
    is_published = models.BooleanField(
        default=True,
        verbose_name="Publicado",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Material"
        verbose_name_plural = "Materiais"



class AdminProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="admin_profile",
        verbose_name="Conta de administrador",
    )
    tlc = models.OneToOneField(
        TLCUnit,
        on_delete=models.PROTECT,
        related_name="administrator",
        verbose_name="TLC administrado",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Data de criação",
    )

    def __str__(self):
        return f"{self.user.username} — {self.tlc.name}"

    class Meta:
        ordering = ["user__username"]
        verbose_name = "Administrador"
        verbose_name_plural = "Administradores"


class SuperAdminProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="superadmin_profile",
        verbose_name="Conta de SuperADM",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Data de criação",
    )

    def __str__(self):
        return self.user.username

    class Meta:
        verbose_name = "Superadministrador"
        verbose_name_plural = "Superadministradores"


class ForumPost(models.Model):
    CATEGORIES = [
        ("duvidas", "Dúvidas"),
        ("compartilhamentos", "Compartilhamentos"),
        ("discussoes", "Discussões"),
    ]

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="forum_posts",
        verbose_name="Autor",
    )
    tlc = models.ForeignKey(
        TLCUnit,
        on_delete=models.PROTECT,
        related_name="forum_posts",
        verbose_name="Igreja",
    )
    title = models.CharField(
        max_length=200,
        verbose_name="Título",
    )
    content = models.TextField(
        verbose_name="Conteúdo",
    )
    category = models.CharField(
        max_length=30,
        choices=CATEGORIES,
        verbose_name="Categoria",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Publicação do fórum"
        verbose_name_plural = "Publicações do fórum"


class ForumLike(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="forum_likes",
    )
    post = models.ForeignKey(
        ForumPost,
        on_delete=models.CASCADE,
        related_name="likes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "post"],
                name="unique_forum_like_per_user",
            )
        ]
        verbose_name = "Curtida de publicação"
        verbose_name_plural = "Curtidas de publicações"


class ForumComment(models.Model):
    post = models.ForeignKey(
        ForumPost,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="forum_comments",
    )
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="replies",
        verbose_name="Comentário respondido",
    )
    content = models.TextField(
        verbose_name="Comentário",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Comentário de {self.author.username}"

    class Meta:
        ordering = ["created_at"]
        verbose_name = "Comentário do fórum"
        verbose_name_plural = "Comentários do fórum"


class CommentLike(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="comment_likes",
    )
    comment = models.ForeignKey(
        ForumComment,
        on_delete=models.CASCADE,
        related_name="likes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "comment"],
                name="unique_comment_like_per_user",
            )
        ]
        verbose_name = "Curtida de comentário"
        verbose_name_plural = "Curtidas de comentários"
