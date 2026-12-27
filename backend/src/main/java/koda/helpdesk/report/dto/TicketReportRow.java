package koda.helpdesk.report.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.ticket.model.TicketPriority;
import koda.helpdesk.ticket.model.TicketStatus;
import koda.helpdesk.ticket.model.TicketType;

/** Only the ticket columns that the report needs. */
public record TicketReportRow(
    String ticketNumber,
    String title,
    String category,
    String supportTeam,
    TicketType type,
    TicketPriority priority,
    TicketStatus status,
    String requesterName,
    String requesterEmail,
    String assignee,
    OffsetDateTime createdAt,
    OffsetDateTime resolvedAt,
    OffsetDateTime closedAt) {
}
