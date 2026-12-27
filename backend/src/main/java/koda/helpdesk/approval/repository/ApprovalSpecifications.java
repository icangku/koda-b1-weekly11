package koda.helpdesk.approval.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import koda.helpdesk.approval.dto.ApprovalFilter;
import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.ticket.model.TicketStatus;

public final class ApprovalSpecifications {

  private ApprovalSpecifications() {
  }

  /** @param teamIds teams the viewer may see, or null for all teams */
  public static Specification<TicketApproval> withFilterAndScope(ApprovalFilter filter, List<Long> teamIds) {
    return (root, query, cb) -> {
      Path<Ticket> ticket = root.get("ticket");
      List<Predicate> predicates = new ArrayList<>();

      if (teamIds != null) {
        predicates.add(ticket.get("supportTeam").get("id").in(teamIds));
      }
      if (filter.status() != null) {
        predicates.add(cb.equal(root.get("status"), filter.status()));
        // A cancelled ticket keeps its request as history, but nobody has to decide on it
        if (filter.status() == ApprovalStatus.PENDING) {
          predicates.add(cb.equal(ticket.get("status"), TicketStatus.OPEN));
        }
      }
      if (StringUtils.hasText(filter.search())) {
        String pattern = "%" + filter.search().trim().toLowerCase() + "%";
        predicates.add(cb.or(
            cb.like(cb.lower(ticket.get("title")), pattern),
            cb.like(cb.lower(ticket.get("ticketNumber")), pattern)));
      }
      if (filter.categoryId() != null) {
        predicates.add(cb.equal(ticket.get("category").get("id"), filter.categoryId()));
      }
      if (filter.supportTeamId() != null) {
        predicates.add(cb.equal(ticket.get("supportTeam").get("id"), filter.supportTeamId()));
      }
      if (filter.assigneeId() != null) {
        predicates.add(cb.equal(ticket.get("assignee").get("id"), filter.assigneeId()));
      }
      if (filter.priority() != null) {
        predicates.add(cb.equal(ticket.get("priority"), filter.priority()));
      }
      if (filter.requestedFrom() != null) {
        predicates.add(cb.greaterThanOrEqualTo(root.get("requestedAt"), filter.requestedFrom()));
      }
      if (filter.requestedTo() != null) {
        predicates.add(cb.lessThanOrEqualTo(root.get("requestedAt"), filter.requestedTo()));
      }
      return cb.and(predicates.toArray(new Predicate[0]));
    };
  }
}
