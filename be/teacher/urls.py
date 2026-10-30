from django.urls import path

from teacher import views

urlpatterns = [
    path("", views.TeacherProfileView.as_view(), name="teacher-profile"),
    path("documents/", views.TeacherDocumentList.as_view(), name="teacher-documents"),
    # Before the <pid:pk> route, or "defer" is read as a document id.
    path("documents/defer/", views.TeacherDocumentDefer.as_view(), name="teacher-document-defer"),
    path("documents/<pid:pk>/", views.TeacherDocumentDetail.as_view(), name="teacher-document"),
    path("cv/", views.TeacherCvView.as_view(), name="teacher-cv"),
    path("experience/", views.TeacherExperienceList.as_view(), name="teacher-experience"),
    path("experience/<pid:pk>/", views.TeacherExperienceDetail.as_view(), name="teacher-experience-detail"),
]
