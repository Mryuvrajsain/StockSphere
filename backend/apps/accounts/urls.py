from django.urls import path
from apps.accounts.views import (
    RegisterOrgView, LoginView, RefreshTokenView, LogoutView, MeView, InviteUserView, AcceptInviteView
)

urlpatterns = [
    path('register-org/', RegisterOrgView.as_view(), name='register-org'),
    path('login/', LoginView.as_view(), name='login'),
    path('refresh/', RefreshTokenView.as_view(), name='refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('invite/', InviteUserView.as_view(), name='invite'),
    path('accept-invite/', AcceptInviteView.as_view(), name='accept-invite'),
]
