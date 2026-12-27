package koda.helpdesk.report.controller;

import java.time.OffsetDateTime;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import koda.helpdesk.approval.dto.ApprovalFilter;
import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.report.service.ApprovalReportService;
import koda.helpdesk.ticket.model.TicketPriority;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/approvals")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Helpdesk ticket reporting and CSV export")
public class ApprovalReportController {

  private final ApprovalReportService approvalReportService;

  @GetMapping(value = "/export", produces = "text/csv")
  @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
  @Operation(summary = "Export filtered approval requests to CSV (Supervisor and Admin only)")
  public ResponseEntity<StreamingResponseBody> exportCsv(
      @RequestParam(required = false) String search,
      @RequestParam(required = false) ApprovalStatus status,
      @RequestParam(required = false) TicketPriority priority,
      @RequestParam(required = false) Long categoryId,
      @RequestParam(required = false) Long supportTeamId,
      @RequestParam(required = false) Long assigneeId,
      @RequestParam(required = false) OffsetDateTime requestedFrom,
      @RequestParam(required = false) OffsetDateTime requestedTo,
      @RequestParam(defaultValue = "desc") String sortDir,
      @AuthenticationPrincipal Jwt jwt) {
    ApprovalFilter filter = new ApprovalFilter(
        search, status, priority, categoryId, supportTeamId, assigneeId, requestedFrom, requestedTo);
    return CsvResponse.attachment("kodadesk-approvals",
        approvalReportService.export(filter, sortDir, jwt.getSubject()));
  }
}
