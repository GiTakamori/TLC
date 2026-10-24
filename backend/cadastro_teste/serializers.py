
from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import MemberProfile, TLCUnit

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
        required=False,
        allow_null=True,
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
