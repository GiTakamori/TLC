
from django.urls import path

from .views import (
    login_member,
    register_member,
    logout_member,
    member_profile,
    change_password,
    manage_categories,
)

urlpatterns = [
    path("cadastro/", register_member, name="register_member"),
    path("login/", login_member, name="login_member"),
    path("logout/", logout_member, name="logout_member"),
    path("perfil/", member_profile, name="member_profile"),
    path("alterar-senha/", change_password, name="change_password"),
    path("categorias/", manage_categories, name="manage_categories"),
]
