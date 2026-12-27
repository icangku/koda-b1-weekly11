package koda.helpdesk.report.repository;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Root;
import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.report.dto.ApprovalReportRow;
import koda.helpdesk.report.dto.TicketReportRow;
import koda.helpdesk.ticket.entity.Ticket;

/**
 * Reads report rows one batch at a time. Every batch is a short transaction of
 * its own, so a slow download doesn't occupy a database connection.
 */
@Repository
public class ReportRepository {

  @PersistenceContext
  private EntityManager entityManager;

  /** Upper limit for a report: rows added while it is written would shift the batches. */
  @Transactional(readOnly = true)
  public long findLastId(Class<?> entity) {
    CriteriaBuilder cb = entityManager.getCriteriaBuilder();
    CriteriaQuery<Long> query = cb.createQuery(Long.class);
    query.select(cb.coalesce(cb.max(query.from(entity).<Long>get("id")), 0L));
    return entityManager.createQuery(query).getSingleResult();
  }

  @Transactional(readOnly = true)
  public List<TicketReportRow> findTickets(Specification<Ticket> filter, Sort.Order order, long lastId, int offset,
      int limit) {
    CriteriaBuilder cb = entityManager.getCriteriaBuilder();
    CriteriaQuery<TicketReportRow> query = cb.createQuery(TicketReportRow.class);
    Root<Ticket> ticket = query.from(Ticket.class);
    Join<Object, Object> requester = ticket.join("requester");

    query.select(cb.construct(TicketReportRow.class,
        ticket.get("ticketNumber"),
        ticket.get("title"),
        ticket.join("category").get("name"),
        ticket.join("supportTeam").get("name"),
        ticket.get("ticketType"),
        ticket.get("priority"),
        ticket.get("status"),
        requester.get("fullName"),
        requester.get("email"),
        ticket.join("assignee", JoinType.LEFT).get("fullName"),
        ticket.get("createdAt"),
        ticket.get("resolvedAt"),
        ticket.get("closedAt")));
    return fetch(query, ticket, filter, order, lastId, offset, limit);
  }

  @Transactional(readOnly = true)
  public List<ApprovalReportRow> findApprovals(Specification<TicketApproval> filter, Sort.Order order, long lastId,
      int offset, int limit) {
    CriteriaBuilder cb = entityManager.getCriteriaBuilder();
    CriteriaQuery<ApprovalReportRow> query = cb.createQuery(ApprovalReportRow.class);
    Root<TicketApproval> approval = query.from(TicketApproval.class);
    Join<Object, Object> ticket = approval.join("ticket");

    query.select(cb.construct(ApprovalReportRow.class,
        ticket.get("ticketNumber"),
        ticket.get("title"),
        ticket.join("category").get("name"),
        ticket.join("supportTeam").get("name"),
        ticket.get("priority"),
        ticket.get("status"),
        approval.join("requestedBy").get("fullName"),
        approval.get("status"),
        approval.get("requestedAt"),
        approval.join("decidedBy", JoinType.LEFT).get("fullName"),
        approval.get("decidedAt"),
        approval.get("rejectionReason")));
    return fetch(query, approval, filter, order, lastId, offset, limit);
  }

  private <E, R> List<R> fetch(CriteriaQuery<R> query, Root<E> root, Specification<E> filter, Sort.Order order,
      long lastId, int offset, int limit) {
    CriteriaBuilder cb = entityManager.getCriteriaBuilder();
    query.where(filter.toPredicate(root, query, cb), cb.lessThanOrEqualTo(root.get("id"), lastId));
    // The id makes the order the same for every batch when the sorted values are equal
    query.orderBy(
        order.isAscending() ? cb.asc(root.get(order.getProperty())) : cb.desc(root.get(order.getProperty())),
        order.isAscending() ? cb.asc(root.get("id")) : cb.desc(root.get("id")));
    return entityManager.createQuery(query).setFirstResult(offset).setMaxResults(limit).getResultList();
  }
}
