
from django.urls import path

from .views import (
    login_member,
    register_member,
    logout_member,
    member_profile,
    change_password,
    manage_categories,
    manage_materials,
    verify_session,
    stream_material_video,
)

urlpatterns = [
    path("cadastro/", register_member, name="register_member"),
    path("login/", login_member, name="login_member"),
    path("verificar-sessao/", verify_session, name="verify_session"),
    path("logout/", logout_member, name="logout_member"),
    path("perfil/", member_profile, name="member_profile"),
    path("alterar-senha/", change_password, name="change_password"),
    path("categorias/", manage_categories, name="manage_categories"),
    path("materiais/", manage_materials, name="manage_materials"),
    path("materiais/<int:material_id>/video/", stream_material_video, name="stream_material_video"),
    path("materiais/<int:material_id>/", manage_materials, name="manage_material_detail"),
]
