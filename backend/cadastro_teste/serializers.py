
from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (MemberProfile, TLCUnit, Category, Material, Regional, Subregion, Diocese, AdminProfile)

User = get_user_model()


class MemberRegistrationSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20)
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False,
    )
    tlc_id = serializers.PrimaryKeyRelatedField(
        queryset=TLCUnit.objects.all(),
        source="tlc",
        required=True,
        allow_null=False,
    )

    def validate_email(self, value):
        email = value.strip().lower()

        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "Já existe uma conta cadastrada com esse e-mail."
            )

        return email

    def validate_phone(self, value):
        phone = value.strip()

        if not phone:
            raise serializers.ValidationError(
                "O celular é obrigatório."
            )

        if MemberProfile.objects.filter(phone=phone).exists():
            raise serializers.ValidationError(
                "Já existe uma conta cadastrada com esse celular."
            )

        return phone

    def validate_full_name(self, value):
        name = value.strip()

        if not name:
            raise serializers.ValidationError(
                "O nome completo é obrigatório."
            )

        return name


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "kind",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class MaterialSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
    )

    class Meta:
        model = Material
        fields = [
            "id",
            "title",
            "description",
            "additional_info",
            "category",
            "category_name",
            "file",
            "material_type",
            "kind",
            "cover_image",
            "is_published",
            "views",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        category = attrs.get(
            "category",
            getattr(self.instance, "category", None),
        )

        kind = attrs.get(
            "kind",
            getattr(self.instance, "kind", "material"),
        )

        if category and category.kind != kind:
            raise serializers.ValidationError({
                "category": (
                    "A categoria selecionada não corresponde "
                    "ao tipo deste conteúdo."
                )
            })

        return attrs


class RegionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Regional
        fields = ["id", "name"]
        read_only_fields = ["id"]

    def validate_name(self, value):
        name = value.strip()

        if not name:
            raise serializers.ValidationError(
                "O nome da regional é obrigatório."
            )

        queryset = Regional.objects.filter(name__iexact=name)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "Já existe uma regional com esse nome."
            )

        return name


class SubregionSerializer(serializers.ModelSerializer):
    regional_name = serializers.CharField(
        source="regional.name",
        read_only=True,
    )

    class Meta:
        model = Subregion
        fields = ["id", "name", "regional", "regional_name"]
        read_only_fields = ["id", "regional_name"]

    def validate_name(self, value):
        name = value.strip()

        if not name:
            raise serializers.ValidationError(
                "O nome da sub-região é obrigatório."
            )

        regional = self.initial_data.get(
            "regional",
            getattr(self.instance, "regional_id", None),
        )

        queryset = Subregion.objects.filter(
            name__iexact=name,
            regional_id=regional,
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "Já existe uma sub-região com esse nome nessa regional."
            )

        return name


class DioceseSerializer(serializers.ModelSerializer):
    subregion_name = serializers.CharField(
        source="subregion.name",
        read_only=True,
    )

    class Meta:
        model = Diocese
        fields = ["id", "name", "subregion", "subregion_name"]
        read_only_fields = ["id", "subregion_name"]

    def validate_name(self, value):
        name = value.strip()

        if not name:
            raise serializers.ValidationError(
                "O nome da diocese é obrigatório."
            )

        subregion = self.initial_data.get(
            "subregion",
            getattr(self.instance, "subregion_id", None),
        )

        queryset = Diocese.objects.filter(
            name__iexact=name,
            subregion_id=subregion,
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "Já existe uma diocese com esse nome nessa sub-região."
            )
        return name

class TLCUnitManagementSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    diocese = serializers.PrimaryKeyRelatedField(
        queryset=Diocese.objects.select_related(
            "subregion__regional"
            ).all()
    )
    admin_email = serializers.EmailField(write_only=True)
    admin_password = serializers.CharField(
        write_only=True,
        min_length=8,
        required=False,
        allow_blank=True,
        trim_whitespace=False,
    )

    def validate_name(self, value):
        name = value.strip()

        if not name:
            raise serializers.ValidationError(
                "O nome da Igreja não pode ficar vazio."
            )

        return name

    def validate_admin_email(self, value):
        email = value.strip().lower()

        queryset = User.objects.filter(email__iexact=email)

        if self.instance:
            admin = getattr(self.instance, "administrator", None)

            if admin:
                queryset = queryset.exclude(pk=admin.user.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "Já existe uma conta cadastrada com este e-mail."
            )
        return email

    def validate(self, attrs):
        name = attrs.get(
            "name",
            self.instance.name if self.instance else None
        )
        diocese = attrs.get(
            "diocese",
            self.instance.diocese if self.instance else None
        )

        if name and diocese:
            queryset = TLCUnit.objects.filter(
                name__iexact=name,
                diocese=diocese
            )

            if self.instance:
                queryset = queryset.exclude(pk=self.instance.pk)

            if queryset.exists():
                raise serializers.ValidationError({
                    "name": "Já existe uma Igreja com esse nome nesta Diocese."
                })

        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)

        data["id"] = instance.id
        data["diocese_name"] = instance.diocese.name
        data["subregion_name"] = instance.diocese.subregion.name
        data["regional_name"] = instance.diocese.subregion.regional.name

        try:
            data["admin_email"] = instance.administrator.user.email
        except AdminProfile.DoesNotExist:
            data["admin_email"] = ""

        return data