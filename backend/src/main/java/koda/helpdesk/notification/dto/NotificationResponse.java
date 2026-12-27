package koda.helpdesk.notification.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.notification.entity.Notification;
import koda.helpdesk.notification.model.NotificationType;

public record NotificationResponse(
    Long id,
    Long ticketId,
    String ticketNumber,
    NotificationType type,
    String title,
    String message,
    Boolean isRead,
    OffsetDateTime readAt,
    OffsetDateTime createdAt) {

  public static NotificationResponse from(Notification notification) {
    return new NotificationResponse(
        notification.getId(),
        notification.getTicket() != null ? notification.getTicket().getId() : null,
        notification.getTicket() != null ? notification.getTicket().getTicketNumber() : null,
        notification.getType(),
        notification.getTitle(),
        notification.getMessage(),
        notification.getIsRead(),
        notification.getReadAt(),
        notification.getCreatedAt());
  }
}
