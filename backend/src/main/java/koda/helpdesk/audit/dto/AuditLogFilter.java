package koda.helpdesk.audit.dto;

import java.time.OffsetDateTime;

import koda.helpdesk.audit.model.AuditAction;

public record AuditLogFilter(
    String search,
    Long actorId,
    AuditAction action,
    String entityType,
    String entityId,
    OffsetDateTime createdFrom,
    OffsetDateTime createdTo,
    String sortBy,
    String sortDir) {
}
