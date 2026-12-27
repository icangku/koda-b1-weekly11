package koda.helpdesk.approval.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.ticket.model.TicketPriority;
import koda.helpdesk.ticket.model.TicketStatus;

public record ApprovalResponse(
    Long id,
    Long ticketId,
    String ticketNumber,
    String ticketTitle,
    TicketStatus ticketStatus,
    TicketPriority priority,
    Long categoryId,
    String categoryName,
    Long supportTeamId,
    String supportTeamName,
    Long requestedById,
    String requestedByName,
    ApprovalStatus status,
    String rejectionReason,
    Long decidedById,
    String decidedByName,
    OffsetDateTime requestedAt,
    OffsetDateTime decidedAt,
    Long version) {

  public static ApprovalResponse from(TicketApproval approval) {
    Ticket ticket = approval.getTicket();
    return new ApprovalResponse(
        approval.getId(),
        ticket.getId(),
        ticket.getTicketNumber(),
        ticket.getTitle(),
        ticket.getStatus(),
        ticket.getPriority(),
        ticket.getCategory().getId(),
        ticket.getCategory().getName(),
        ticket.getSupportTeam().getId(),
        ticket.getSupportTeam().getName(),
        approval.getRequestedBy().getId(),
        approval.getRequestedBy().getFullName(),
        approval.getStatus(),
        approval.getRejectionReason(),
        approval.getDecidedBy() != null ? approval.getDecidedBy().getId() : null,
        approval.getDecidedBy() != null ? approval.getDecidedBy().getFullName() : null,
        approval.getRequestedAt(),
        approval.getDecidedAt(),
        approval.getVersion());
  }
}
