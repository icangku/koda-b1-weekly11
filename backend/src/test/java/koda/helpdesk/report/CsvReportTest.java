package koda.helpdesk.report;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import koda.helpdesk.IntegrationTest;
import koda.helpdesk.category.entity.Category;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.user.entity.User;

/** Uses real HTTP requests, because streaming works differently in MockMvc. */
class CsvReportTest extends IntegrationTest {

  @LocalServerPort
  private int port;
  @Autowired
  private JdbcTemplate jdbc;

  private final HttpClient client = HttpClient.newHttpClient();
  private User requester;
  private User agent;
  private User supervisor;
  private SupportTeam team;
  private Category category;

  @BeforeEach
  void setUp() {
    requester = createUser("REQUESTER");
    agent = createUser("AGENT");
    supervisor = createUser("SUPERVISOR");
    team = createTeam(supervisor, agent);
    category = createCategory(team, true);
  }

  @Test
  void ticketReport_hasHeadersAndEscapesFormulas() throws Exception {
    createTicket(requester, category, "=HYPERLINK(1) é, \\\"quoted\\\"");

    HttpResponse<String> response = download("/api/tickets/export", supervisor);

    assertThat(response.statusCode()).isEqualTo(200);
    assertThat(response.headers().firstValue("Content-Type")).hasValue("text/csv;charset=UTF-8");
    assertThat(response.headers().firstValue("Content-Disposition").orElseThrow())
        .startsWith("attachment").contains("kodadesk-tickets-").contains(".csv");
    assertThat(response.headers().firstValue("Cache-Control").orElseThrow()).contains("no-store");
    List<CSVRecord> rows = parse(response);
    assertThat(rows).hasSize(1);
    assertThat(rows.getFirst().get("Title")).isEqualTo("'=HYPERLINK(1) é, \"quoted\"");
    assertThat(rows.getFirst().get("Requester Email")).isEqualTo(requester.getEmail());
    assertThat(rows.getFirst().get("Assignee")).isEmpty();
  }

  @Test
  void ticketReport_containsEveryRowOnceAcrossBatches() throws Exception {
    // Same created_at for all rows, so only the id keeps the batches in order
    jdbc.update("""
        insert into tickets (ticket_number, requester_id, category_id, support_team_id, title, description,
                             ticket_type, priority, status, created_at)
        select 'BULK-' || ? || '-' || n, ?, ?, ?, 'Bulk ' || n, 'Bulk description', 'INCIDENT',
               case when n % 2 = 0 then 'LOW' else 'HIGH' end, 'OPEN', timestamptz '2026-01-01 00:00:00Z'
        from generate_series(1, 1201) n
        """, category.getId(), requester.getId(), category.getId(), team.getId());

    List<CSVRecord> rows = parse(download("/api/tickets/export", supervisor));
    assertThat(rows).hasSize(1201);
    assertThat(new HashSet<>(rows.stream().map(row -> row.get("Ticket Number")).toList())).hasSize(1201);

    assertThat(parse(download("/api/tickets/export?priority=LOW&categoryId=" + category.getId(), supervisor)))
        .hasSize(600).allMatch(row -> row.get("Priority").equals("LOW"));
    assertThat(parse(download("/api/tickets/export?createdFrom=2026-01-02T00:00:00Z", supervisor))).isEmpty();
  }

  @Test
  void approvalReport_showsDecisions() throws Exception {
    long id = createTicket(requester, category, "New monitor");
    long approvalId = read(getAs("/api/tickets/" + id, requester), "$.approval.id");
    call(org.springframework.http.HttpMethod.POST, "/api/approvals/" + approvalId + "/reject", supervisor,
        "{\"version\": 0, \"reason\": \"+No budget\"}");

    List<CSVRecord> rows = parse(download("/api/approvals/export?status=REJECTED", supervisor));

    assertThat(rows).hasSize(1);
    assertThat(rows.getFirst().get("Approval Status")).isEqualTo("REJECTED");
    assertThat(rows.getFirst().get("Decided By")).isEqualTo(supervisor.getFullName());
    assertThat(rows.getFirst().get("Rejection Reason")).isEqualTo("'+No budget");
    assertThat(parse(download("/api/approvals/export?status=APPROVED", supervisor))).isEmpty();
  }

  @Test
  void reports_areLimitedByRoleAndTeam() throws Exception {
    createTicket(requester, category, "Visible to my team");
    User otherSupervisor = createUser("SUPERVISOR");
    createTeam(otherSupervisor, createUser("AGENT"));
    User admin = createUser("ADMIN");

    for (String report : List.of("/api/tickets/export", "/api/approvals/export")) {
      assertThat(download(report, requester).statusCode()).isEqualTo(403);
      assertThat(download(report, agent).statusCode()).isEqualTo(403);
      assertThat(download(report, createUser("SUPERVISOR")).statusCode()).isEqualTo(403);
      assertThat(parse(download(report, supervisor))).hasSize(1);
      assertThat(parse(download(report, otherSupervisor))).isEmpty();
      assertThat(parse(download(report + "?supportTeamId=" + team.getId(), otherSupervisor))).isEmpty();
      assertThat(parse(download(report + "?supportTeamId=" + team.getId(), admin))).hasSize(1);
    }
    assertThat(jdbc.queryForList(
        "select entity_id from audit_logs where action = 'REPORT_EXPORT_REQUESTED' and actor_id = ? order by id",
        String.class, admin.getId())).containsExactly("TICKET", "APPROVAL");
  }

  @Test
  void invalidSort_isRefusedWithJsonError() throws Exception {
    HttpResponse<String> response = download("/api/tickets/export?sortBy=passwordHash", supervisor);
    assertThat(response.statusCode()).isEqualTo(400);
    assertThat(response.body()).contains("INVALID_SORT_FIELD");
  }

  private HttpResponse<String> download(String path, User user) throws Exception {
    return client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
        .header("Authorization", "Bearer " + token(user))
        .header("Accept", "text/csv")
        .build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
  }

  private List<CSVRecord> parse(HttpResponse<String> response) throws Exception {
    assertThat(response.statusCode()).isEqualTo(200);
    try (CSVParser parser = CSVParser.parse(response.body(),
        CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).get())) {
      return parser.getRecords();
    }
  }
}
