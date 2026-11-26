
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
    manage_regionais,
    manage_regional_detail,
    manage_subregioes,
    manage_subregiao_detail,
    manage_dioceses,
    manage_diocese_detail,
    manage_igrejas,
    manage_igreja_detail,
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
        # Hierarquia - SuperADM
    path("hierarquia/regionais/", manage_regionais, name="manage_regionais"),
    path("hierarquia/regionais/<int:regional_id>/", manage_regional_detail, name="manage_regional_detail"),

    path("hierarquia/subregioes/", manage_subregioes, name="manage_subregioes"),
    path("hierarquia/subregioes/<int:subregiao_id>/", manage_subregiao_detail, name="manage_subregiao_detail"),

    path("hierarquia/dioceses/", manage_dioceses, name="manage_dioceses"),
    path("hierarquia/dioceses/<int:diocese_id>/", manage_diocese_detail, name="manage_diocese_detail"),

    # Gerenciamento de Igrejas - SuperADM
    path("igrejas/", manage_igrejas, name="manage_igrejas"),
    path("igrejas/<int:igreja_id>/", manage_igreja_detail, name="manage_igreja_detail"),
]
