package koda.helpdesk.audit.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.audit.entity.AuditLog;
import koda.helpdesk.audit.model.AuditAction;

public record AuditLogResponse(
    Long id,
    Long actorId,
    String actorName,
    AuditAction action,
    String entityType,
    String entityId,
    String correlationId,
    OffsetDateTime createdAt) {

  public static AuditLogResponse from(AuditLog auditLog) {
    return new AuditLogResponse(
        auditLog.getId(),
        auditLog.getActor() != null ? auditLog.getActor().getId() : null,
        auditLog.getActor() != null ? auditLog.getActor().getFullName() : null,
        auditLog.getAction(),
        auditLog.getEntityType(),
        auditLog.getEntityId(),
        auditLog.getCorrelationId(),
        auditLog.getCreatedAt());
  }
}
