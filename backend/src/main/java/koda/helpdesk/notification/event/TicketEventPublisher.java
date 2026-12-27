package koda.helpdesk.notification.event;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import koda.helpdesk.notification.model.NotificationType;
import koda.helpdesk.team.entity.SupportTeamMember;
import koda.helpdesk.team.model.TeamMemberRole;
import koda.helpdesk.team.repository.SupportTeamMemberRepository;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.user.entity.User;
import lombok.RequiredArgsConstructor;

/** Decides who hears about a ticket change and publishes it as an application event. */
@Component
@RequiredArgsConstructor
public class TicketEventPublisher {

  private final ApplicationEventPublisher eventPublisher;
  private final SupportTeamMemberRepository teamMemberRepository;

  public void publish(NotificationType type, Ticket ticket, User actor) {
    String number = ticket.getTicketNumber();
    switch (type) {
      case TICKET_CREATED -> send(type, ticket, number + " has been created.", requester(ticket));
      case TICKET_ASSIGNED, TICKET_REASSIGNED ->
        send(type, ticket, number + " has been assigned to you.", assignee(ticket));
      case TICKET_STATUS_CHANGED ->
        send(type, ticket, number + " is now " + label(ticket) + ".", othersInvolved(ticket, actor));
      case NEW_PUBLIC_REPLY ->
        send(type, ticket, actor.getFullName() + " replied to " + number + ".", othersInvolved(ticket, actor));
      case TICKET_RESOLVED -> send(type, ticket, number + " has been resolved.", requester(ticket));
      case TICKET_REOPENED ->
        send(type, ticket, number + " was reopened by the requester.", assignee(ticket));
      case APPROVAL_REQUESTED ->
        send(type, ticket, number + " needs your approval.", approvers(ticket));
      case APPROVAL_APPROVED ->
        send(type, ticket, "Your request " + number + " was approved.", requester(ticket));
      case APPROVAL_REJECTED ->
        send(type, ticket, "Your request " + number + " was rejected.", requester(ticket));
    }
  }

  private void send(NotificationType type, Ticket ticket, String message, Stream<User> recipients) {
    List<Long> recipientIds = recipients.filter(Objects::nonNull).map(User::getId).distinct().toList();
    if (!recipientIds.isEmpty()) {
      eventPublisher.publishEvent(
          new TicketEvent(UUID.randomUUID().toString(), type, ticket.getId(), message, recipientIds));
    }
  }

  private Stream<User> requester(Ticket ticket) {
    return Stream.of(ticket.getRequester());
  }

  private Stream<User> assignee(Ticket ticket) {
    return Stream.ofNullable(ticket.getAssignee());
  }

  private Stream<User> othersInvolved(Ticket ticket, User actor) {
    return Stream.concat(requester(ticket), assignee(ticket))
        .filter(user -> user != null && !user.getId().equals(actor.getId()));
  }

  /** Supervisors of the team, except a requester who can't decide on their own request. */
  private Stream<User> approvers(Ticket ticket) {
    return teamMemberRepository
        .findBySupportTeamIdAndMemberRoleAndIsActiveTrue(ticket.getSupportTeam().getId(), TeamMemberRole.SUPERVISOR)
        .stream()
        .map(SupportTeamMember::getUser)
        .filter(user -> !user.getId().equals(ticket.getRequester().getId()));
  }

  private String label(Ticket ticket) {
    return switch (ticket.getStatus()) {
      case OPEN -> "Open";
      case IN_PROGRESS -> "In Progress";
      case PENDING -> "On Hold";
      case RESOLVED -> "Resolved";
      case CLOSED -> "Closed";
      case CANCELLED -> "Cancelled";
    };
  }
}
