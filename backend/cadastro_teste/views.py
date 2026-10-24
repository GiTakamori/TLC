from django.shortcuts import render

from django.contrib.auth import get_user_model
from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import MemberProfile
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
    identifier = request.data.get("identifier", "").strip()
    password = request.data.get("password", "")

    if not identifier or not password:
        return Response(
            {"error": "Informe seu e-mail ou celular e sua senha."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=identifier).first()

    if user is None:
        profile = MemberProfile.objects.filter(
            phone=identifier
        ).select_related("user").first()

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

    return Response(
        {
            "message": "Login realizado com sucesso.",
            "token": token.key,
            "member": {
                "full_name": authenticated_user.member_profile.full_name,
                "email": authenticated_user.email,
                "phone": authenticated_user.member_profile.phone,
            },
        },
        status=status.HTTP_200_OK,
    )
