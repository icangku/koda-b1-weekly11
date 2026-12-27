package koda.helpdesk.approval.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.approval.model.ApprovalStatus;

/** Approval as part of a ticket; a ticket without one doesn't need approval. */
public record TicketApprovalSummary(
    Long id,
    ApprovalStatus status,
    String rejectionReason,
    Long decidedById,
    String decidedByName,
    OffsetDateTime requestedAt,
    OffsetDateTime decidedAt,
    Long version) {

  public static TicketApprovalSummary from(TicketApproval approval) {
    return new TicketApprovalSummary(
        approval.getId(),
        approval.getStatus(),
        approval.getRejectionReason(),
        approval.getDecidedBy() != null ? approval.getDecidedBy().getId() : null,
        approval.getDecidedBy() != null ? approval.getDecidedBy().getFullName() : null,
        approval.getRequestedAt(),
        approval.getDecidedAt(),
        approval.getVersion());
  }
}
