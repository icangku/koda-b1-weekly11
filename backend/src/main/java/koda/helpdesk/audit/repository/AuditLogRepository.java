package koda.helpdesk.audit.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.repository.Repository;

import koda.helpdesk.audit.entity.AuditLog;

/** Only offers insert and search, so audit logs can't be changed or deleted from code. */
public interface AuditLogRepository extends Repository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {

  AuditLog save(AuditLog auditLog);

  @Override
  @EntityGraph(attributePaths = { "actor" })
  Page<AuditLog> findAll(Specification<AuditLog> spec, Pageable pageable);
}
