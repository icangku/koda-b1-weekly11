package koda.helpdesk.report.service;

import java.util.Arrays;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditService;
import koda.helpdesk.report.dto.TicketReportRow;
import koda.helpdesk.report.repository.ReportRepository;
import koda.helpdesk.ticket.dto.TicketFilterCriteria;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.ticket.repository.TicketSpecifications;
import koda.helpdesk.ticket.service.TicketServiceImpl;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TicketReportServiceImpl implements TicketReportService {

  private static final List<String> HEADER = List.of(
      "Ticket Number", "Title", "Category", "Support Team", "Type", "Priority", "Status", "Requester Name",
      "Requester Email", "Assignee", "Created At", "Resolved At", "Closed At");

  private final ReportScopeService scopeService;
  private final ReportRepository reportRepository;
  private final CsvReportWriter csvWriter;
  private final AuditService auditService;

  @Override
  public StreamingResponseBody export(TicketFilterCriteria criteria, String currentUsername) {
    List<Long> teamIds = scopeService.findTeamIds(currentUsername);
    Sort.Order order = TicketServiceImpl.resolveSort(criteria).iterator().next();

    Specification<Ticket> filter = TicketSpecifications.withFilterAndScope(criteria, null, true, null);
    if (teamIds != null) {
      filter = filter.and((root, query, cb) -> root.get("supportTeam").get("id").in(teamIds));
    }
    Specification<Ticket> scoped = filter;
    auditService.recordStandalone(AuditAction.REPORT_EXPORT_REQUESTED, "TICKET");

    return output -> {
      long lastId = reportRepository.findLastId(Ticket.class);
      csvWriter.write(output, HEADER,
          (offset, limit) -> reportRepository.findTickets(scoped, order, lastId, offset, limit),
          this::columns);
    };
  }

  private List<Object> columns(TicketReportRow row) {
    return Arrays.asList(
        row.ticketNumber(), row.title(), row.category(), row.supportTeam(), row.type(), row.priority(),
        row.status(), row.requesterName(), row.requesterEmail(), row.assignee(), row.createdAt(),
        row.resolvedAt(), row.closedAt());
  }
}
