from django.urls import path

from school import views

urlpatterns = [
    path("", views.SchoolProfileView.as_view(), name="school-profile"),
    path("dashboard/", views.SchoolDashboardView.as_view(), name="school-dashboard"),
    path("documents/", views.SchoolDocumentList.as_view(), name="school-documents"),
    path("documents/<pid:pk>/", views.SchoolDocumentDetail.as_view(), name="school-document"),
]
