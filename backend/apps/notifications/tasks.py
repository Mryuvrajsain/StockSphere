from celery import shared_task
from django.core.mail import send_mail
from apps.notifications.models import Notification
from apps.users.models import OrgMembership

@shared_task
def send_notification_task(org_id, notification_type, title, message):
    memberships = OrgMembership.objects.filter(organization_id=org_id).select_related('user')
    for m in memberships:
        Notification.objects.create(
            organization_id=org_id,
            user=m.user,
            notification_type=notification_type,
            title=title,
            message=message
        )
        # Send email console log for dev
        send_mail(
            subject=title,
            message=message,
            from_email='noreply@inventorysystem.com',
            recipient_list=[m.user.email],
            fail_silently=True
        )
