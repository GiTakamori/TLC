from django.urls import path

from .views import login_member, register_member

urlpatterns = [
    path("cadastro/", register_member, name="register_member"),
    path("login/", login_member, name="login_member"),
]
