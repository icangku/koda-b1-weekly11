package koda.helpdesk.approval.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.ticket.model.TicketPriority;

/** Query parameters shared by the approval list and the approval report. */
public record ApprovalFilter(
    String search,
    ApprovalStatus status,
    TicketPriority priority,
    Long categoryId,
    Long supportTeamId,
    Long assigneeId,
    OffsetDateTime requestedFrom,
    OffsetDateTime requestedTo) {
}
