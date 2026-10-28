
from django.contrib.auth import get_user_model, authenticate
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import MemberProfile, TLCUnit
from .serializers import MemberRegistrationSerializer


User = get_user_model()


@api_view(["POST"])
@permission_classes([AllowAny])
def register_member(request):
    serializer = MemberRegistrationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    with transaction.atomic():
        user = User.objects.create_user(
            username=data["email"],
            email=data["email"],
            password=data["password"],
            first_name=data["full_name"],
        )

        profile = MemberProfile.objects.create(
            user=user,
            full_name=data["full_name"],
            phone=data["phone"],
            tlc=data.get("tlc"),
        )

        token = Token.objects.create(user=user)

    return Response(
        {
            "message": "Conta criada com sucesso.",
            "token": token.key,
            "member": {
                "id": profile.id,
                "full_name": profile.full_name,
                "email": user.email,
                "phone": profile.phone,
                "tlc_id": profile.tlc_id,
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_member(request):
    identifier = request.data.get("identifier", "")
    password = request.data.get("password", "")

    if not isinstance(identifier, str) or not isinstance(password, str):
        return Response(
            {"error": "Informe seu e-mail ou celular e sua senha."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    identifier = identifier.strip()

    if not identifier or not password:
        return Response(
            {"error": "Informe seu e-mail ou celular e sua senha."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=identifier).first()

    if user is None:
        profile = (
            MemberProfile.objects.filter(phone=identifier)
            .select_related("user")
            .first()
        )
        if profile is not None:
            user = profile.user

    if user is None:
        return Response(
            {"error": "E-mail/celular ou senha inválidos."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    authenticated_user = authenticate(
        request,
        username=user.username,
        password=password,
    )

    if authenticated_user is None:
        return Response(
            {"error": "E-mail/celular ou senha inválidos."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    token, _ = Token.objects.get_or_create(user=authenticated_user)
    profile = getattr(authenticated_user, "member_profile", None)

    member_data = None
    if profile is not None:
        member_data = {
            "id": profile.id,
            "full_name": profile.full_name,
            "email": authenticated_user.email,
            "phone": profile.phone,
            "tlc_id": profile.tlc_id,
        }

    return Response(
        {
            "message": "Login realizado com sucesso.",
            "token": token.key,
            "member": member_data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_member(request):
    if request.auth:
        request.auth.delete()

    return Response(
        {"message": "Logout realizado com sucesso."},
        status=status.HTTP_200_OK,
    )


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def member_profile(request):
    profile = get_object_or_404(
        MemberProfile.objects.select_related("user"),
        user=request.user,
    )
    user = request.user

    if request.method == "PATCH":
        data = request.data

        if "full_name" in data:
            full_name = data["full_name"]
            if not isinstance(full_name, str) or not full_name.strip():
                return Response(
                    {"error": "O nome completo é obrigatório."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            profile.full_name = full_name.strip()
            user.first_name = full_name.strip()

        if "phone" in data:
            phone = data["phone"]
            if not isinstance(phone, str) or not phone.strip():
                return Response(
                    {"error": "O celular é obrigatório."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            phone = phone.strip()
            phone_exists = MemberProfile.objects.filter(
                phone=phone
            ).exclude(pk=profile.pk).exists()

            if phone_exists:
                return Response(
                    {"error": "Este celular já está cadastrado."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            profile.phone = phone

        if "email" in data:
            email = data["email"]
            if not isinstance(email, str):
                return Response(
                    {"error": "Informe um e-mail válido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            email = email.strip().lower()
            if not email or "@" not in email:
                return Response(
                    {"error": "Informe um e-mail válido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            email_exists = User.objects.filter(
                email__iexact=email
            ).exclude(pk=user.pk).exists()

            username_exists = User.objects.filter(
                username__iexact=email
            ).exclude(pk=user.pk).exists()

            if email_exists or username_exists:
                return Response(
                    {"error": "Este e-mail já está cadastrado."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.email = email
            user.username = email

        if "tlc_id" in data:
            tlc_id = data["tlc_id"]

            if tlc_id is None or tlc_id == "":
                profile.tlc = None
            else:
                try:
                    profile.tlc = TLCUnit.objects.get(pk=tlc_id)
                except (TLCUnit.DoesNotExist, ValueError, TypeError):
                    return Response(
                        {"error": "O TLC informado não existe."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        with transaction.atomic():
            profile.save()
            user.save()

    return Response(
        {
            "id": profile.id,
            "full_name": profile.full_name,
            "email": user.email,
            "phone": profile.phone,
            "tlc_id": profile.tlc_id,
        },
        status=status.HTTP_200_OK,
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    current_password = request.data.get("current_password", "")
    new_password = request.data.get("new_password", "")

    if not isinstance(current_password, str) or not isinstance(new_password, str):
        return Response(
            {"error": "Informe a senha atual e a nova senha."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not current_password or not new_password:
        return Response(
            {"error": "Informe a senha atual e a nova senha."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not request.user.check_password(current_password):
        return Response(
            {"error": "A senha atual está incorreta."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(new_password) < 8:
        return Response(
            {"error": "A nova senha deve ter pelo menos 8 caracteres."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if current_password == new_password:
        return Response(
            {"error": "A nova senha deve ser diferente da senha atual."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    request.user.set_password(new_password)
    request.user.save(update_fields=["password"])

    return Response(
        {"message": "Senha alterada com sucesso."},
        status=status.HTTP_200_OK,
    )

