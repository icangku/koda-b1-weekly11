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
import koda.helpdesk.report.service.TicketReportService;
import koda.helpdesk.ticket.dto.TicketFilterCriteria;
import koda.helpdesk.ticket.model.TicketPriority;
import koda.helpdesk.ticket.model.TicketStatus;
import koda.helpdesk.ticket.model.TicketType;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Helpdesk ticket reporting and CSV export")
public class TicketReportController {

  private final TicketReportService ticketReportService;

  @GetMapping(value = "/export", produces = "text/csv")
  @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
  @Operation(summary = "Export filtered tickets to CSV (Supervisor and Admin only)")
  public ResponseEntity<StreamingResponseBody> exportCsv(
      @RequestParam(required = false) String search,
      @RequestParam(required = false) Long categoryId,
      @RequestParam(required = false) Long supportTeamId,
      @RequestParam(required = false) Long assigneeId,
      @RequestParam(required = false) TicketType ticketType,
      @RequestParam(required = false) TicketPriority priority,
      @RequestParam(required = false) TicketStatus status,
      @RequestParam(required = false) OffsetDateTime createdFrom,
      @RequestParam(required = false) OffsetDateTime createdTo,
      @RequestParam(defaultValue = "createdAt") String sortBy,
      @RequestParam(defaultValue = "desc") String sortDir,
      @AuthenticationPrincipal Jwt jwt) {

    TicketFilterCriteria criteria = new TicketFilterCriteria(
        search, categoryId, supportTeamId, assigneeId, ticketType,
        priority, status, createdFrom, createdTo, sortBy, sortDir, null, null, false);
    return CsvResponse.attachment("kodadesk-tickets", ticketReportService.export(criteria, jwt.getSubject()));
  }
}