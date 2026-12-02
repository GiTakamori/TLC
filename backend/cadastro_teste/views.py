
from django.contrib.auth import get_user_model, authenticate
from django.db import transaction
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404
from django.http import StreamingHttpResponse, HttpResponse
import mimetypes
import re
from django.core import signing

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    parser_classes,
)
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import (
    MemberProfile,
    TLCUnit,
    AdminProfile,
    SuperAdminProfile,
    Category,
    Material,
    Regional,
    Subregion,
    Diocese,
    ForumPost,
    ForumLike,
    ForumComment,
    CommentLike,
)

from .serializers import (
    MemberRegistrationSerializer,
    CategorySerializer,
    MaterialSerializer,
    RegionalSerializer,
    SubregionSerializer,
    DioceseSerializer,
    TLCUnitManagementSerializer,
)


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

    superadmin_profile = SuperAdminProfile.objects.filter(
        user=authenticated_user
    ).first()

    admin_profile = (
        AdminProfile.objects
        .select_related("tlc")
        .filter(user=authenticated_user)
        .first()
    )

    member_profile = (
        MemberProfile.objects
        .select_related("tlc")
        .filter(user=authenticated_user)
        .first()
    )

    if superadmin_profile is not None:
        role = "superadmin"
        superadmin_data = {
            "id": superadmin_profile.id,
            "email": authenticated_user.email,
        }
        admin_data = None
        member_data = None

    elif admin_profile is not None:
        role = "admin"

        admin_data = {
            "id": admin_profile.id,
            "email": authenticated_user.email,
            "tlc_id": admin_profile.tlc_id,
            "tlc_name": admin_profile.tlc.name,
        }

        member_data = None
        superadmin_data = None

    elif member_profile is not None:
        role = "member"

        member_data = {
             "id": member_profile.id,
             "full_name": member_profile.full_name,
             "email": authenticated_user.email,
             "phone": member_profile.phone,
             "tlc_id": member_profile.tlc_id,
             "profile_image": (
                 request.build_absolute_uri(member_profile.profile_image.url)
                 if member_profile.profile_image
                 else None
            ),
        }

        admin_data = None
        superadmin_data = None

    else:
        return Response(
            {"error": "Esta conta não possui um perfil de membro, administrador ou SuperADM."},
            status=status.HTTP_403_FORBIDDEN,
        )

    token, _ = Token.objects.get_or_create(user=authenticated_user)

    return Response(
        {
            "message": "Login realizado com sucesso.",
            "token": token.key,
            "role": role,
            "member": member_data,
            "admin": admin_data,
            "superadmin": superadmin_data,
        },
        status=status.HTTP_200_OK,
    )



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def verify_session(request):
    superadmin_profile = SuperAdminProfile.objects.filter(
        user=request.user
    ).first()

    if superadmin_profile is not None:
        return Response(
            {"role": "superadmin"},
            status=status.HTTP_200_OK,
        )

    admin_profile = AdminProfile.objects.filter(
        user=request.user
    ).first()

    if admin_profile is not None:
        return Response(
            {"role": "admin"},
            status=status.HTTP_200_OK,
        )

    member_profile = MemberProfile.objects.filter(
        user=request.user
    ).first()

    if member_profile is not None:
        return Response(
            {
                "role": "member",
                "member": {
                    "id": member_profile.id,
                    "full_name": member_profile.full_name,
                    "email": request.user.email,
                    "phone": member_profile.phone,
                    "profile_image": (
                        request.build_absolute_uri(member_profile.profile_image.url)
                        if member_profile.profile_image
                        else None
                    ),
                },
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {"error": "Perfil não encontrado."},
        status=status.HTTP_403_FORBIDDEN,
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


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def member_profile(request):
    profile = get_object_or_404(
        MemberProfile.objects.select_related("user"),
        user=request.user,
    )
    user = request.user

    if request.method == "DELETE":
        if profile.profile_image:
            profile.profile_image.delete(save=True)

        return Response(
            {"message": "Foto de perfil removida com sucesso."},
            status=status.HTTP_200_OK,
        )

    if request.method == "PATCH":
        data = request.data
        if "profile_image" in request.FILES:
            profile.profile_image = request.FILES["profile_image"]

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
            "profile_image": (
                request.build_absolute_uri(profile.profile_image.url)
                if profile.profile_image
                else None
            ),
        },
        status=status.HTTP_200_OK,
    )



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_church_members(request):
    if is_superadmin(request.user):
        tlc_id = request.query_params.get("tlc_id")

        if not tlc_id:
            return Response(
                {"error": "Informe a Igreja que deseja consultar."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        tlc = TLCUnit.objects.filter(pk=tlc_id).first()

        if tlc is None:
            return Response(
                {"error": "Igreja não encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )

    else:
        admin_profile = getattr(request.user, "admin_profile", None)

        if admin_profile is None:
            return Response(
                {"error": "Apenas administradores de Igreja ou o SuperADM podem acessar esta lista."},
                status=status.HTTP_403_FORBIDDEN,
            )

        tlc = admin_profile.tlc

    members = (
        MemberProfile.objects
        .filter(tlc=tlc)
        .select_related("user")
        .order_by("full_name")
    )

    data = [
        {
            "id": member.id,
            "full_name": member.full_name,
            "email": member.user.email,
            "phone": member.phone or "",
            "profile_image": (request.build_absolute_uri(member.profile_image.url)
            if member.profile_image
            else None ),
        }
        for member in members
    ]

    return Response(data, status=status.HTTP_200_OK)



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


@api_view(["GET", "POST", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def manage_categories(request):
    tlc, error = get_tlc_for_admin_request(request)

    if error is not None:
        return error

    # LISTAR CATEGORIAS
    if request.method == "GET":
        categories = Category.objects.filter(tlc=tlc)

        serializer = CategorySerializer(categories, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)

    # CADASTRAR CATEGORIA
    if request.method == "POST":
        serializer = CategorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        name = serializer.validated_data["name"].strip()

        category_exists = Category.objects.filter(
            tlc=tlc,
            name__iexact=name,
        ).exists()

        if category_exists:
            return Response(
                {"error": "Já existe uma categoria com esse nome."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        category = serializer.save(tlc=tlc, name=name)

        return Response(
            CategorySerializer(category).data,
            status=status.HTTP_201_CREATED,
        )

    # LOCALIZAR CATEGORIA PARA EDITAR OU EXCLUIR
    category_id = request.data.get("id")

    if not category_id:
        return Response(
            {"error": "Informe o ID da categoria."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category = Category.objects.filter(
        id=category_id,
        tlc=tlc,
    ).first()

    if category is None:
        return Response(
            {"error": "Categoria não encontrada."},
            status=status.HTTP_404_NOT_FOUND,
        )

    # EDITAR CATEGORIA
    if request.method == "PATCH":
        serializer = CategorySerializer(
            category,
            data={"name": request.data.get("name")},
        )

        serializer.is_valid(raise_exception=True)

        name = serializer.validated_data["name"].strip()

        category_exists = Category.objects.filter(
            tlc=tlc,
            name__iexact=name,
        ).exclude(id=category.id).exists()

        if category_exists:
            return Response(
                {"error": "Já existe uma categoria com esse nome."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer.save(name=name)

        return Response(
            CategorySerializer(category).data,
            status=status.HTTP_200_OK,
        )

    # EXCLUIR CATEGORIA
    target_id = request.data.get("target_category_id")
    materials_count = category.materials.count()

    if materials_count > 0 and not target_id:
        return Response(
            {
                "error": (
                    f"Esta categoria possui {materials_count} conteúdo(s). "
                    "Escolha outra categoria para transferi-los."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if target_id:
        target_category = Category.objects.filter(
            id=target_id,
            tlc=tlc,
        ).first()

        if target_category is None:
            return Response(
                {"error": "Categoria de destino não encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if target_category.id == category.id:
            return Response(
                {"error": "Escolha uma categoria diferente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    with transaction.atomic():
        if materials_count > 0:
            category.materials.update(category=target_category)

        category.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_recent_member_materials(request):
    member_profile = (
        MemberProfile.objects
        .select_related("tlc")
        .filter(user=request.user)
        .first()
    )

    if member_profile is None or member_profile.tlc is None:
        return Response(
            {"error": "Não foi possível identificar a Igreja deste membro."},
            status=status.HTTP_403_FORBIDDEN,
        )

    materials = (
        Material.objects
        .filter(
            category__tlc=member_profile.tlc,
            is_published=True,
        )
        .select_related("category")
        .order_by("-created_at")[:10]
    )

    serializer = MaterialSerializer(materials, many=True)

    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_member_categories(request):
    member_profile = (
        MemberProfile.objects
        .select_related("tlc")
        .filter(user=request.user)
        .first()
    )

    if member_profile is None or member_profile.tlc is None:
        return Response(
            {"error": "Não foi possível identificar a Igreja deste membro."},
            status=status.HTTP_403_FORBIDDEN,
        )

    categories = (
        Category.objects
        .filter(tlc=member_profile.tlc)
        .order_by("name")
    )

    serializer = CategorySerializer(categories, many=True)

    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_member_materials(request):
    member_profile = (
        MemberProfile.objects
        .select_related("tlc")
        .filter(user=request.user)
        .first()
    )

    if member_profile is None or member_profile.tlc is None:
        return Response(
            {"error": "Não foi possível identificar a Igreja deste membro."},
            status=status.HTTP_403_FORBIDDEN,
        )

    materials = (
        Material.objects
        .filter(
            category__tlc=member_profile.tlc,
            is_published=True,
        )
        .select_related("category")
    )

    category_id = request.query_params.get("category")
    kind = request.query_params.get("kind")

    if category_id:
        materials = materials.filter(category_id=category_id)

    if kind:
        if kind not in ["curso", "material"]:
            return Response(
                {"error": "Tipo de conteúdo inválido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        materials = materials.filter(kind=kind)

    materials = materials.order_by("-created_at")

    serializer = MaterialSerializer(materials, many=True)

    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET", "POST", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def manage_materials(request, material_id=None):
        # Identifica o TLC que será gerenciado.
    tlc, error = get_tlc_for_admin_request(request)

    if error is not None:
        return error

    # Busca somente conteúdos pertencentes ao TLC do administrador.
    materials = Material.objects.filter(
      category__tlc=tlc
    ).select_related("category")

    # GET: lista os conteúdos ou consulta um conteúdo específico.
    if request.method == "GET":
        if material_id is not None:
            material = get_object_or_404(materials, pk=material_id)
            serializer = MaterialSerializer(material)
            return Response(serializer.data, status=status.HTTP_200_OK)

        serializer = MaterialSerializer(materials, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # POST: cadastra um novo conteúdo.
    if request.method == "POST":
        serializer = MaterialSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        category = serializer.validated_data["category"]

        if category.tlc_id != tlc.id:
            return Response(
                {"error": "A categoria selecionada não pertence ao seu TLC."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        material = serializer.save()

        return Response(
            MaterialSerializer(material).data,
            status=status.HTTP_201_CREATED,
        )

    # Para editar ou excluir, precisamos localizar o conteúdo.
    if material_id is None:
        return Response(
            {"error": "Informe o ID do conteúdo."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    material = get_object_or_404(materials, pk=material_id)

    # DELETE: exclui o conteúdo.
    if request.method == "DELETE":
        material.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PUT/PATCH: atualiza um conteúdo existente.
    partial = request.method == "PATCH"

    serializer = MaterialSerializer(
        material,
        data=request.data,
        partial=partial,
    )
    serializer.is_valid(raise_exception=True)

    category = serializer.validated_data.get("category")

    if category is not None and category.tlc_id != tlc.id:
        return Response(
            {"error": "A categoria selecionada não pertence ao seu TLC."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    material = serializer.save()

    return Response(
        MaterialSerializer(material).data,
        status=status.HTTP_200_OK,
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def authorize_material_video(request, material_id):
    material = get_object_or_404(
        Material.objects.select_related("category__tlc"),
        pk=material_id,
        material_type="video",
    )

    user = request.user

    # SuperADM: pode acessar qualquer TLC.
    if is_superadmin(user):
        pass

    # ADM: pode acessar todos os vídeos do próprio TLC.
    else:
        admin_profile = (
            AdminProfile.objects
            .filter(user=user)
            .first()
        )

        if admin_profile is not None:
            if material.category.tlc_id != admin_profile.tlc_id:
                return Response(
                    {"error": "Você não tem acesso a este vídeo."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        # Membro: pode acessar somente vídeos publicados do próprio TLC.
        else:
            member_profile = (
                MemberProfile.objects
                .filter(user=user)
                .first()
            )

            if (
                member_profile is None
                or member_profile.tlc_id is None
                or material.category.tlc_id != member_profile.tlc_id
                or not material.is_published
            ):
                return Response(
                    {"error": "Você não tem acesso a este vídeo."},
                    status=status.HTTP_403_FORBIDDEN,
                )

    token = signing.dumps(
        {"material_id": material.id},
        salt="material-video",
    )

    return Response(
        {"video_token": token},
        status=status.HTTP_200_OK,
    )


def stream_material_video(request, material_id):
    # Verifica a autorização temporária.
    video_token = request.GET.get("token")

    if not video_token:
        return HttpResponse(status=403)

    try:
        token_data = signing.loads(
            video_token,
            salt="material-video",
            max_age=60 * 60 * 4,
        )
    except signing.BadSignature:
        return HttpResponse(status=403)

    if token_data.get("material_id") != material_id:
        return HttpResponse(status=403)

    # Localiza o vídeo autorizado.
    material = get_object_or_404(
        Material,
        pk=material_id,
        material_type="video",
    )

    if not material.file:
        return HttpResponse(status=404)

    file_handle = material.file.open("rb")
    file_size = material.file.size

    range_header = request.headers.get("Range")

    content_type, _ = mimetypes.guess_type(material.file.name)
    content_type = content_type or "application/octet-stream"

    start = 0
    end = file_size - 1

    if range_header:
        match = re.fullmatch(
            r"bytes=(\d*)-(\d*)",
            range_header.strip(),
        )

        if not match:
            file_handle.close()
            response = HttpResponse(status=416)
            response["Content-Range"] = f"bytes */{file_size}"
            return response

        range_start, range_end = match.groups()

        if not range_start and not range_end:
            file_handle.close()
            response = HttpResponse(status=416)
            response["Content-Range"] = f"bytes */{file_size}"
            return response

        if range_start:
            start = int(range_start)

            if range_end:
                end = int(range_end)

        else:
            suffix_length = int(range_end)

            if suffix_length <= 0:
                file_handle.close()
                response = HttpResponse(status=416)
                response["Content-Range"] = f"bytes */{file_size}"
                return response

            start = max(file_size - suffix_length, 0)
            end = file_size - 1

        if start >= file_size or start > end:
            file_handle.close()
            response = HttpResponse(status=416)
            response["Content-Range"] = f"bytes */{file_size}"
            return response

        end = min(end, file_size - 1)

    content_length = end - start + 1

    file_handle.seek(start)

    def file_iterator():
        remaining = content_length

        try:
            while remaining > 0:
                chunk = file_handle.read(min(8192, remaining))

                if not chunk:
                    break

                remaining -= len(chunk)
                yield chunk
        finally:
            file_handle.close()

    response = StreamingHttpResponse(
        file_iterator(),
        status=206 if range_header else 200,
        content_type=content_type,
    )

    response["Accept-Ranges"] = "bytes"
    response["Content-Length"] = str(content_length)
    response["Content-Disposition"] = "inline"

    if range_header:
        response["Content-Range"] = (
            f"bytes {start}-{end}/{file_size}"
        )

    return response


    

def is_superadmin(user):
    return SuperAdminProfile.objects.filter(user=user).exists()


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_dashboard_stats(request):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode acessar estas estatísticas."},
            status=status.HTTP_403_FORBIDDEN,
        )

    return Response(
        {
            "members_count": MemberProfile.objects.count(),
        },
        status=status.HTTP_200_OK,
    )


def get_tlc_for_admin_request(request):
    """
    Identifica qual TLC será gerenciado pela requisição.

    ADM: acessa somente o próprio TLC.
    SuperADM: pode informar o TLC pelo parâmetro tlc_id.
    """

    admin_profile = (
        AdminProfile.objects
        .select_related("tlc")
        .filter(user=request.user)
        .first()
    )

    requested_tlc_id = request.query_params.get("tlc_id")

    # ADM comum: permanece limitado à própria Igreja.
    if admin_profile is not None:
        if (
            requested_tlc_id is not None
            and str(admin_profile.tlc_id) != str(requested_tlc_id)
        ):
            return None, Response(
                {"error": "Você não tem permissão para acessar esta Igreja."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return admin_profile.tlc, None

    # SuperADM: precisa informar qual Igreja deseja gerenciar.
    if is_superadmin(request.user):
        if not requested_tlc_id:
            return None, Response(
                {"error": "Informe o ID da Igreja que deseja gerenciar."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            requested_tlc_id = int(requested_tlc_id)
        except (TypeError, ValueError):
            return None, Response(
                {"error": "O ID da Igreja informado é inválido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        tlc = TLCUnit.objects.filter(pk=requested_tlc_id).first()

        if tlc is None:
            return None, Response(
                {"error": "Igreja não encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return tlc, None

    # Qualquer outro usuário não possui acesso administrativo.
    return None, Response(
        {"error": "Acesso permitido somente para administradores."},
        status=status.HTTP_403_FORBIDDEN,
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_regionais(request):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        regionais = Regional.objects.all()
        serializer = RegionalSerializer(regionais, many=True)
        return Response(serializer.data)

    serializer = RegionalSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def manage_regional_detail(request, regional_id):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    regional = get_object_or_404(Regional, id=regional_id)

    if request.method == "PATCH":
        serializer = RegionalSerializer(
            regional,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    try:
        regional.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except ProtectedError:
        return Response(
            {"error": "Não é possível excluir esta regional porque ela possui sub-regiões vinculadas."},
            status=status.HTTP_409_CONFLICT,
        )



@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_subregioes(request):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        subregioes = Subregion.objects.select_related("regional").all()
        serializer = SubregionSerializer(subregioes, many=True)
        return Response(serializer.data)

    serializer = SubregionSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def manage_subregiao_detail(request, subregiao_id):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    subregiao = get_object_or_404(Subregion, id=subregiao_id)

    if request.method == "PATCH":
        serializer = SubregionSerializer(
            subregiao,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    try:
        subregiao.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except ProtectedError:
        return Response(
            {"error": "Não é possível excluir esta sub-região porque ela possui dioceses vinculadas."},
            status=status.HTTP_409_CONFLICT,
        )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_dioceses(request):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        dioceses = Diocese.objects.select_related("subregion").all()
        serializer = DioceseSerializer(dioceses, many=True)
        return Response(serializer.data)

    serializer = DioceseSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def manage_diocese_detail(request, diocese_id):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar a hierarquia."},
            status=status.HTTP_403_FORBIDDEN,
        )

    diocese = get_object_or_404(Diocese, id=diocese_id)

    if request.method == "PATCH":
        serializer = DioceseSerializer(
            diocese,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    try:
        diocese.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except ProtectedError:
        return Response(
            {"error": "Não é possível excluir esta diocese porque ela possui TLCs vinculados."},
            status=status.HTTP_409_CONFLICT,
        )

@api_view(["GET"])
@permission_classes([AllowAny])
def list_public_igrejas(request):
    igrejas = TLCUnit.objects.select_related(
        "diocese"
    ).order_by("name", "diocese__name")

    data = [
        {
            "id": igreja.id,
            "name": igreja.name,
            "diocese": igreja.diocese.name,
        }
        for igreja in igrejas
    ]

    return Response(data, status=status.HTTP_200_OK)

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_igrejas(request):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar igrejas."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        igrejas = TLCUnit.objects.select_related(
            "diocese__subregion__regional",
            "administrator__user",
        ).all()

        serializer = TLCUnitManagementSerializer(
            igrejas,
            many=True,
        )

        return Response(serializer.data)

    serializer = TLCUnitManagementSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    dados = serializer.validated_data

    senha = dados.get("admin_password", "")

    if not senha:
        return Response(
            {"admin_password": "A senha inicial do ADM é obrigatória."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    email = dados["admin_email"]

    User = get_user_model()

    if User.objects.filter(username__iexact=email).exists():
        return Response(
            {"admin_email": "Já existe uma conta com esse nome de usuário."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        with transaction.atomic():
            igreja = TLCUnit.objects.create(
                name=dados["name"],
                diocese=dados["diocese"],
            )

            usuario = User.objects.create_user(
                username=email,
                email=email,
                password=senha,
            )

            AdminProfile.objects.create(
                user=usuario,
                tlc=igreja,
            )

        resposta = TLCUnitManagementSerializer(igreja)

        return Response(
            resposta.data,
            status=status.HTTP_201_CREATED,
        )

    except Exception as error:
        return Response(
            {"error": f"Não foi possível cadastrar a Igreja: {str(error)}"},
            status=status.HTTP_400_BAD_REQUEST,
        )


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def manage_igreja_detail(request, igreja_id):
    if not is_superadmin(request.user):
        return Response(
            {"error": "Apenas o SuperADM pode gerenciar igrejas."},
            status=status.HTTP_403_FORBIDDEN,
        )

    igreja = get_object_or_404(
        TLCUnit.objects.select_related(
            "diocese__subregion__regional",
            "administrator__user",
        ),
        id=igreja_id,
    )

    serializer = TLCUnitManagementSerializer(
        igreja,
        data=request.data,
        partial=True,
    )

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    dados = serializer.validated_data

    try:
        with transaction.atomic():
            if "name" in dados:
                igreja.name = dados["name"]

            if "diocese" in dados:
                igreja.diocese = dados["diocese"]

            igreja.save()

            admin = igreja.administrator
            usuario = admin.user

            if "admin_email" in dados:
                email = dados["admin_email"]
                usuario.email = email
                usuario.username = email

            senha = dados.get("admin_password", "")

            if senha:
                usuario.set_password(senha)

            if "admin_email" in dados or senha:
                usuario.save()

        resposta = TLCUnitManagementSerializer(igreja)

        return Response(resposta.data)

    except AdminProfile.DoesNotExist:
        return Response(
            {"error": "Esta Igreja ainda não possui um administrador vinculado."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    except Exception as error:
        return Response(
            {"error": f"Não foi possível atualizar a Igreja: {str(error)}"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    
def get_tlc_for_forum_request(request):
    # ADM e SuperADM utilizam a identificação administrativa.
    if (
        is_superadmin(request.user)
        or AdminProfile.objects.filter(user=request.user).exists()
    ):
        return get_tlc_for_admin_request(request)

    # Membro utiliza a Igreja vinculada ao próprio perfil.
    member_profile = (
        MemberProfile.objects
        .select_related("tlc")
        .filter(user=request.user)
        .first()
    )

    if member_profile is None or member_profile.tlc is None:
        return None, Response(
            {"error": "Não foi possível identificar a Igreja deste usuário."},
            status=status.HTTP_403_FORBIDDEN,
        )

    return member_profile.tlc, None    
def serialize_forum_post(post, request):
    author = post.author

    member_profile = MemberProfile.objects.filter(
        user=author
    ).first()

    if member_profile:
        author_name = member_profile.full_name
        author_image = (
            request.build_absolute_uri(member_profile.profile_image.url)
            if member_profile.profile_image
            else None
        )
    elif is_superadmin(author):
        author_name = author.first_name or "SuperADM"
        author_image = None
    else:
        author_name = author.first_name or "Administrador"
        author_image = None

    return {
        "id": post.id,
        "title": post.title,
        "content": post.content,
        "category": post.category,
        "author": {
            "id": author.id,
            "name": author_name,
            "profile_image": author_image,
        },
        "tlc_id": post.tlc_id,
        "created_at": post.created_at,
        "updated_at": post.updated_at,
        "likes_count": post.likes.count(),
        "liked_by_user": post.likes.filter(
            user=request.user
        ).exists(),
        "comments_count": post.comments.count(),
    }

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_forum_posts(request):
    tlc, error = get_tlc_for_forum_request(request)

    if error is not None:
        return error

    # GET: listar publicações da Igreja.
    if request.method == "GET":
        posts = (
            ForumPost.objects
            .filter(tlc=tlc)
            .select_related("author")
            .order_by("-created_at")
        )

        data = [
            serialize_forum_post(post, request)
            for post in posts
        ]

        return Response(data, status=status.HTTP_200_OK)

    # POST: criar uma publicação.
    title = request.data.get("title", "")
    content = request.data.get("content", "")
    category = request.data.get("category", "")

    if not isinstance(title, str) or not title.strip():
        return Response(
            {"error": "O título é obrigatório."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not isinstance(content, str) or not content.strip():
        return Response(
            {"error": "O conteúdo da publicação é obrigatório."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    valid_categories = [
        choice[0] for choice in ForumPost.CATEGORIES
    ]

    if category not in valid_categories:
        return Response(
            {"error": "A categoria informada é inválida."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    post = ForumPost.objects.create(
        author=request.user,
        tlc=tlc,
        title=title.strip(),
        content=content.strip(),
        category=category,
    )

    return Response(
        serialize_forum_post(post, request),
        status=status.HTTP_201_CREATED,
    )


def serialize_forum_comment(comment, request, children_by_parent):
    author = comment.author

    member_profile = MemberProfile.objects.filter(
        user=author
    ).first()

    if member_profile:
        author_name = member_profile.full_name
        author_image = (
            request.build_absolute_uri(member_profile.profile_image.url)
            if member_profile.profile_image
            else None
        )
    elif is_superadmin(author):
        author_name = author.first_name or "SuperADM"
        author_image = None
    else:
        author_name = author.first_name or "Administrador"
        author_image = None

    return {
        "id": comment.id,
        "content": comment.content,
        "parent_id": comment.parent_id,
        "author": {
            "id": author.id,
            "name": author_name,
            "profile_image": author_image,
        },
        "created_at": comment.created_at,
        "updated_at": comment.updated_at,
        "likes_count": comment.likes.count(),
        "liked_by_user": comment.likes.filter(
            user=request.user
        ).exists(),
        "replies": [
            serialize_forum_comment(reply, request, children_by_parent)
            for reply in children_by_parent.get(comment.id, [])
        ],
    }


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def manage_forum_comments(request, post_id):
    tlc, error = get_tlc_for_forum_request(request)

    if error is not None:
        return error

    post = get_object_or_404(
        ForumPost,
        pk=post_id,
        tlc=tlc,
    )

    # GET: listar comentários e respostas.
    if request.method == "GET":
        comments = list(
            ForumComment.objects
            .filter(post=post)
            .select_related("author", "parent")
            .order_by("created_at")
        )

        children_by_parent = {}

        for comment in comments:
            if comment.parent_id is not None:
                children_by_parent.setdefault(
                    comment.parent_id, []
                ).append(comment)

        top_level_comments = [
            comment for comment in comments
            if comment.parent_id is None
        ]

        data = [
            serialize_forum_comment(
                comment,
                request,
                children_by_parent,
            )
            for comment in top_level_comments
        ]

        return Response(data, status=status.HTTP_200_OK)

    # POST: criar comentário ou resposta.
    content = request.data.get("content", "")
    parent_id = request.data.get("parent_id")

    if not isinstance(content, str) or not content.strip():
        return Response(
            {"error": "O comentário não pode ficar vazio."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    parent = None

    if parent_id:
        parent = ForumComment.objects.filter(
            pk=parent_id,
            post=post,
        ).first()

        if parent is None:
            return Response(
                {"error": "O comentário respondido não foi encontrado nesta publicação."},
                status=status.HTTP_404_NOT_FOUND,
            )

    comment = ForumComment.objects.create(
        post=post,
        author=request.user,
        parent=parent,
        content=content.strip(),
    )

    return Response(
        serialize_forum_comment(comment, request, {}),
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_forum_post_like(request, post_id):
    tlc, error = get_tlc_for_forum_request(request)

    if error is not None:
        return error

    post = get_object_or_404(
        ForumPost,
        pk=post_id,
        tlc=tlc,
    )

    like = ForumLike.objects.filter(
        user=request.user,
        post=post,
    ).first()

    if like:
        like.delete()
        liked = False
    else:
        ForumLike.objects.create(
            user=request.user,
            post=post,
        )
        liked = True

    return Response(
        {
            "liked": liked,
            "likes_count": post.likes.count(),
        },
        status=status.HTTP_200_OK,
    )

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_forum_comment_like(request, comment_id):
    tlc, error = get_tlc_for_forum_request(request)

    if error is not None:
        return error

    comment = get_object_or_404(
        ForumComment.objects.select_related("post"),
        pk=comment_id,
        post__tlc=tlc,
    )

    like = CommentLike.objects.filter(
        user=request.user,
        comment=comment,
    ).first()

    if like:
        like.delete()
        liked = False
    else:
        CommentLike.objects.create(
            user=request.user,
            comment=comment,
        )
        liked = True

    return Response(
        {
            "liked": liked,
            "likes_count": comment.likes.count(),
        },
        status=status.HTTP_200_OK,
    )