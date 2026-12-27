package koda.helpdesk.notification.event;

import java.util.List;

import koda.helpdesk.notification.model.NotificationType;

/**
 * Something happened to a ticket that people should hear about. Holds plain
 * values, because it is handled after the transaction that loaded the ticket.
 *
 * @param eventId stable id, used as idempotency key for the external API
 */
public record TicketEvent(
    String eventId,
    NotificationType type,
    Long ticketId,
    String message,
    List<Long> recipientIds) {
}
