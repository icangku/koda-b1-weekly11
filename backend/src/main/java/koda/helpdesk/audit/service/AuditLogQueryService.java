package koda.helpdesk.audit.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import koda.helpdesk.audit.dto.AuditLogFilter;
import koda.helpdesk.audit.dto.AuditLogResponse;
import koda.helpdesk.audit.entity.AuditLog;
import koda.helpdesk.audit.repository.AuditLogRepository;
import koda.helpdesk.common.dto.PageResponse;
import koda.helpdesk.exception.BusinessRuleException;
import koda.helpdesk.user.entity.User;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuditLogQueryService {

  private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "action", "entityType");

  private final AuditLogRepository auditLogRepository;

  @Transactional(readOnly = true)
  public PageResponse<AuditLogResponse> search(AuditLogFilter filter, int page, int size) {
    if (!ALLOWED_SORT_FIELDS.contains(filter.sortBy())) {
      throw new BusinessRuleException("INVALID_SORT_FIELD", "Unsupported sortBy field: " + filter.sortBy());
    }
    Sort.Direction direction = "asc".equalsIgnoreCase(filter.sortDir()) ? Sort.Direction.ASC : Sort.Direction.DESC;
    Sort sort = Sort.by(direction, filter.sortBy()).and(Sort.by(direction, "id"));

    return PageResponse.from(
        auditLogRepository.findAll(matching(filter), PageResponse.pageable(page, size, sort)),
        AuditLogResponse::from);
  }

  private Specification<AuditLog> matching(AuditLogFilter filter) {
    return (root, query, cb) -> {
      List<Predicate> predicates = new ArrayList<>();
      if (StringUtils.hasText(filter.search())) {
        Join<AuditLog, User> actor = root.join("actor", JoinType.LEFT);
        String pattern = "%" + filter.search().trim().toLowerCase() + "%";
        predicates.add(cb.or(
            // Actions are shown with spaces, such as "Ticket Assigned"
            cb.like(cb.lower(root.get("action").as(String.class)), pattern.replace(' ', '_')),
            cb.like(cb.lower(root.get("entityType")), pattern),
            cb.like(cb.lower(root.get("entityId")), pattern),
            cb.like(cb.lower(root.get("correlationId")), pattern),
            cb.like(cb.lower(actor.get("fullName")), pattern),
            cb.like(cb.lower(actor.get("username")), pattern)));
      }
      if (filter.actorId() != null) {
        predicates.add(cb.equal(root.get("actor").get("id"), filter.actorId()));
      }
      if (filter.action() != null) {
        predicates.add(cb.equal(root.get("action"), filter.action()));
      }
      if (StringUtils.hasText(filter.entityType())) {
        predicates.add(cb.equal(root.get("entityType"), filter.entityType().trim().toUpperCase()));
      }
      if (StringUtils.hasText(filter.entityId())) {
        predicates.add(cb.equal(root.get("entityId"), filter.entityId().trim()));
      }
      if (filter.createdFrom() != null) {
        predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), filter.createdFrom()));
      }
      if (filter.createdTo() != null) {
        predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), filter.createdTo()));
      }
      return cb.and(predicates.toArray(new Predicate[0]));
    };
  }
}
