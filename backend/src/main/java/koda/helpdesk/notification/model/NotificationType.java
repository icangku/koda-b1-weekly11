package koda.helpdesk.notification.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum NotificationType {
  TICKET_CREATED("Ticket Created", false),
  TICKET_ASSIGNED("Ticket Assigned", true),
  TICKET_REASSIGNED("Ticket Reassigned", true),
  TICKET_STATUS_CHANGED("Ticket Status Changed", false),
  NEW_PUBLIC_REPLY("New Public Reply", false),
  TICKET_RESOLVED("Ticket Resolved", true),
  TICKET_REOPENED("Ticket Reopened", false),
  APPROVAL_REQUESTED("Approval Requested", false),
  APPROVAL_APPROVED("Approval Approved", false),
  APPROVAL_REJECTED("Approval Rejected", false);

  private final String title;
  /** Also sent by email through the external API. */
  private final boolean emailed;
}
