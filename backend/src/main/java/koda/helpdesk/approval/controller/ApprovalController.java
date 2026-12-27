package koda.helpdesk.approval.controller;

import java.time.OffsetDateTime;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import koda.helpdesk.approval.dto.ApprovalFilter;
import koda.helpdesk.approval.dto.ApprovalResponse;
import koda.helpdesk.approval.dto.ApproveRequest;
import koda.helpdesk.approval.dto.RejectRequest;
import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.approval.service.ApprovalService;
import koda.helpdesk.common.dto.PageResponse;
import koda.helpdesk.ticket.model.TicketPriority;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/approvals")
@PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
@RequiredArgsConstructor
@Tag(name = "Approvals", description = "Approval requests of the supervisor's support teams")
public class ApprovalController {

  private final ApprovalService approvalService;

  @GetMapping
  @Operation(summary = "Search, filter, and paginate approval requests")
  public ResponseEntity<PageResponse<ApprovalResponse>> search(
      @RequestParam(required = false) String search,
      @RequestParam(required = false) ApprovalStatus status,
      @RequestParam(required = false) TicketPriority priority,
      @RequestParam(required = false) Long categoryId,
      @RequestParam(required = false) Long supportTeamId,
      @RequestParam(required = false) Long assigneeId,
      @RequestParam(required = false) OffsetDateTime requestedFrom,
      @RequestParam(required = false) OffsetDateTime requestedTo,
      @RequestParam(defaultValue = "desc") String sortDir,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "10") int size,
      @AuthenticationPrincipal Jwt jwt) {
    ApprovalFilter filter = new ApprovalFilter(
        search, status, priority, categoryId, supportTeamId, assigneeId, requestedFrom, requestedTo);
    return ResponseEntity.ok(approvalService.search(filter, sortDir, page, size, jwt.getSubject()));
  }

  @GetMapping("/{id}")
  @Operation(summary = "Get approval request detail")
  public ResponseEntity<ApprovalResponse> getById(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(approvalService.getById(id, jwt.getSubject()));
  }

  @PostMapping("/{id}/approve")
  @PreAuthorize("hasRole('SUPERVISOR')")
  @Operation(summary = "Approve a PENDING request (Supervisor of the team only)")
  public ResponseEntity<ApprovalResponse> approve(
      @PathVariable Long id,
      @Valid @RequestBody ApproveRequest request,
      @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(approvalService.approve(id, request.version(), jwt.getSubject()));
  }

  @PostMapping("/{id}/reject")
  @PreAuthorize("hasRole('SUPERVISOR')")
  @Operation(summary = "Reject a PENDING request with a reason (Supervisor of the team only)")
  public ResponseEntity<ApprovalResponse> reject(
      @PathVariable Long id,
      @Valid @RequestBody RejectRequest request,
      @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(approvalService.reject(id, request.version(), request.reason(), jwt.getSubject()));
  }
}
