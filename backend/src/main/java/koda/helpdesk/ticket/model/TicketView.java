package koda.helpdesk.ticket.model;

/** Narrows the visible tickets to one part of the user's work. */
public enum TicketView {
  /** Submitted by the user. */
  REQUESTED,
  /** Assigned to the user. */
  ASSIGNED,
  /** In a team that the user supervises. */
  SUPERVISED
}
