package koda.helpdesk.ticket.model;

/** Approval state of a ticket; NOT_REQUIRED means it has no approval request. */
public enum TicketApprovalFilter {
  NOT_REQUIRED, PENDING, APPROVED, REJECTED
}
