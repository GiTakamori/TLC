
from django.urls import path

from .views import (
    login_member,
    register_member,
    logout_member,
    member_profile,
    list_church_members,
    change_password,
    manage_categories,
    manage_materials,
    list_recent_member_materials,
    list_member_categories,
    list_member_materials,
    verify_session,
    stream_material_video,
    authorize_material_video,
    manage_regionais,
    manage_regional_detail,
    manage_subregioes,
    manage_subregiao_detail,
    manage_dioceses,
    manage_diocese_detail,
    manage_igrejas,
    manage_igreja_detail,
    list_public_igrejas,
    superadmin_dashboard_stats,
    manage_forum_posts,
    manage_forum_comments,
    toggle_forum_post_like,
    toggle_forum_comment_like,
)

urlpatterns = [
    path("cadastro/", register_member, name="register_member"),
    path("login/", login_member, name="login_member"),
    path("verificar-sessao/", verify_session, name="verify_session"),
    path("logout/", logout_member, name="logout_member"),
    path("perfil/", member_profile, name="member_profile"),
    path("membros/igreja/", list_church_members, name="list_church_members"),
    path("alterar-senha/", change_password, name="change_password"),
    path("categorias/", manage_categories, name="manage_categories"),
    path("categorias/membro/", list_member_categories, name="list_member_categories"),
    path("materiais/", manage_materials, name="manage_materials"),
    path("materiais/membro/", list_member_materials, name="list_member_materials"),
    path("materiais/<int:material_id>/video/", stream_material_video, name="stream_material_video"),
    path("materiais/recentes/", list_recent_member_materials, name="list_recent_member_materials"),
    path("materiais/<int:material_id>/", manage_materials, name="manage_material_detail"),
    path("materiais/<int:material_id>/video/autorizar/", authorize_material_video, name="authorize_material_video"),
    path("superadmin/estatisticas/", superadmin_dashboard_stats, name="superadmin_dashboard_stats"),
        # Hierarquia - SuperADM
    path("hierarquia/regionais/", manage_regionais, name="manage_regionais"),
    path("hierarquia/regionais/<int:regional_id>/", manage_regional_detail, name="manage_regional_detail"),

    path("hierarquia/subregioes/", manage_subregioes, name="manage_subregioes"),
    path("hierarquia/subregioes/<int:subregiao_id>/", manage_subregiao_detail, name="manage_subregiao_detail"),

    path("hierarquia/dioceses/", manage_dioceses, name="manage_dioceses"),
    path("hierarquia/dioceses/<int:diocese_id>/", manage_diocese_detail, name="manage_diocese_detail"),

    # Gerenciamento de Igrejas - SuperADM
    path("igrejas/disponiveis/", list_public_igrejas, name="list_public_igrejas"),
    path("igrejas/", manage_igrejas, name="manage_igrejas"),
    path("igrejas/<int:igreja_id>/", manage_igreja_detail, name="manage_igreja_detail"),

    # Fórum
    path("forum/publicacoes/", manage_forum_posts, name="manage_forum_posts"),
    path("forum/publicacoes/<int:post_id>/comentarios/", manage_forum_comments, name="manage_forum_comments"),
    path("forum/publicacoes/<int:post_id>/curtir/", toggle_forum_post_like, name="toggle_forum_post_like"),
    path("forum/comentarios/<int:comment_id>/curtir/", toggle_forum_comment_like,name="toggle_forum_comment_like"),
]
