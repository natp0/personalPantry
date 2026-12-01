from django.urls import path

from .views import (
    CategoryListView,
    HouseholdLoginView,
    IntakeConfirmView,
    IntakeView,
    ItemListView,
    LocationListView,
    LogoutView,
    StaffItemListView,
    StaffItemUpdateView,
)

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("locations/", LocationListView.as_view(), name="location-list"),
    path("items/", ItemListView.as_view(), name="item-list"),
    path("staff/items/", StaffItemListView.as_view(), name="staff-item-list"),
    path("staff/items/<int:pk>/", StaffItemUpdateView.as_view(), name="staff-item-update"),
    path("auth/token/", HouseholdLoginView.as_view(), name="household-token"),
    path("auth/session/", HouseholdLoginView.as_view(), name="household-session"),
    path("auth/logout/", LogoutView.as_view(), name="household-logout"),
    path("intake/", IntakeView.as_view(), name="intake"),
    path("intake/<int:pk>/confirm/", IntakeConfirmView.as_view(), name="intake-confirm"),
]
