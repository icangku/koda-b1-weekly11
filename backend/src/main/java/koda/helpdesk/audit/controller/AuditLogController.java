package koda.helpdesk.audit.controller;

import java.time.OffsetDateTime;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import koda.helpdesk.audit.dto.AuditLogFilter;
import koda.helpdesk.audit.dto.AuditLogResponse;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditLogQueryService;
import koda.helpdesk.common.dto.PageResponse;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/audit-logs")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(name = "Audit Logs", description = "Read-only log of important activity (Admin only)")
public class AuditLogController {

  private final AuditLogQueryService auditLogQueryService;

  @GetMapping
  @Operation(summary = "Search, filter, sort, and paginate audit logs")
  public ResponseEntity<PageResponse<AuditLogResponse>> search(
      @RequestParam(required = false) String search,
      @RequestParam(required = false) Long actorId,
      @RequestParam(required = false) AuditAction action,
      @RequestParam(required = false) String entityType,
      @RequestParam(required = false) String entityId,
      @RequestParam(required = false) OffsetDateTime createdFrom,
      @RequestParam(required = false) OffsetDateTime createdTo,
      @RequestParam(defaultValue = "createdAt") String sortBy,
      @RequestParam(defaultValue = "desc") String sortDir,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "10") int size) {
    AuditLogFilter filter = new AuditLogFilter(
        search, actorId, action, entityType, entityId, createdFrom, createdTo, sortBy, sortDir);
    return ResponseEntity.ok(auditLogQueryService.search(filter, page, size));
  }
}
