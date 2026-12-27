package koda.helpdesk.report.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.ticket.model.TicketPriority;
import koda.helpdesk.ticket.model.TicketStatus;

/** Only the approval columns that the report needs. */
public record ApprovalReportRow(
    String ticketNumber,
    String title,
    String category,
    String supportTeam,
    TicketPriority priority,
    TicketStatus ticketStatus,
    String requester,
    ApprovalStatus approvalStatus,
    OffsetDateTime requestedAt,
    String decidedBy,
    OffsetDateTime decidedAt,
    String rejectionReason) {
}
