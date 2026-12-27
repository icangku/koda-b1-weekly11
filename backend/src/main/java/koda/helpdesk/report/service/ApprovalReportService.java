package koda.helpdesk.report.service;

import java.util.Arrays;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import koda.helpdesk.approval.dto.ApprovalFilter;
import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.approval.repository.ApprovalSpecifications;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditService;
import koda.helpdesk.report.dto.ApprovalReportRow;
import koda.helpdesk.report.repository.ReportRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ApprovalReportService {

  private static final List<String> HEADER = List.of(
      "Ticket Number", "Title", "Category", "Support Team", "Priority", "Ticket Status", "Requester",
      "Approval Status", "Requested At", "Decided By", "Decided At", "Rejection Reason");

  private final ReportScopeService scopeService;
  private final ReportRepository reportRepository;
  private final CsvReportWriter csvWriter;
  private final AuditService auditService;

  /** Checks the request and records it before anything is written, so errors still get a proper response. */
  public StreamingResponseBody export(ApprovalFilter filter, String sortDir, String currentUsername) {
    Specification<TicketApproval> scoped = ApprovalSpecifications.withFilterAndScope(
        filter, scopeService.findTeamIds(currentUsername));
    Sort.Order order = "asc".equalsIgnoreCase(sortDir)
        ? Sort.Order.asc("requestedAt")
        : Sort.Order.desc("requestedAt");
    auditService.recordStandalone(AuditAction.REPORT_EXPORT_REQUESTED, "APPROVAL");

    return output -> {
      long lastId = reportRepository.findLastId(TicketApproval.class);
      csvWriter.write(output, HEADER,
          (offset, limit) -> reportRepository.findApprovals(scoped, order, lastId, offset, limit),
          this::columns);
    };
  }

  private List<Object> columns(ApprovalReportRow row) {
    return Arrays.asList(
        row.ticketNumber(), row.title(), row.category(), row.supportTeam(), row.priority(), row.ticketStatus(),
        row.requester(), row.approvalStatus(), row.requestedAt(), row.decidedBy(), row.decidedAt(),
        row.rejectionReason());
  }
}
