package koda.helpdesk.report.service;

import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import koda.helpdesk.ticket.dto.TicketFilterCriteria;

public interface TicketReportService {

  /** Checks the request and records it before anything is written, so errors still get a proper response. */
  StreamingResponseBody export(TicketFilterCriteria criteria, String currentUsername);
}
