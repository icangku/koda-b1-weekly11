package koda.helpdesk.audit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import koda.helpdesk.IntegrationTest;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditService;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.user.entity.User;

class AuditLogTest extends IntegrationTest {

  @Autowired
  private AuditService auditService;
  @Autowired
  private JdbcTemplate jdbc;
  @Autowired
  private PlatformTransactionManager transactionManager;

  private User admin;
  private User requester;
  private User agent;
  private User supervisor;
  private SupportTeam team;

  @BeforeEach
  void setUp() {
    admin = createUser("ADMIN");
    requester = createUser("REQUESTER");
    agent = createUser("AGENT");
    supervisor = createUser("SUPERVISOR");
    team = createTeam(supervisor, agent);
  }

  @Test
  void login_isRecordedWithoutCredentials() throws Exception {
    login(requester.getUsername(), PASSWORD).andExpect(status().isOk());
    login(requester.getUsername(), "wrong-password").andExpect(status().isUnauthorized());

    logs("actorId=" + requester.getId() + "&sortDir=asc")
        .andExpect(jsonPath("$.items[*].action").value(contains("LOGIN_SUCCESS", "LOGIN_FAILED")))
        .andExpect(jsonPath("$.items[0].correlationId").isNotEmpty());
  }

  @Test
  void loginWithUnknownUsername_hasNoActorAndStoresNoUsername() throws Exception {
    login("my-secret-typed-here", PASSWORD).andExpect(status().isUnauthorized());

    assertThat(jdbc.queryForObject(
        "select count(*) from audit_logs where action = 'LOGIN_FAILED' and actor_id is null and entity_id is null",
        Long.class)).isPositive();
    assertThat(jdbc.queryForObject(
        "select count(*) from audit_logs a where a::text like '%my-secret-typed-here%'", Long.class)).isZero();
  }

  @Test
  void ticketChanges_areRecordedWithActorAndEntity() throws Exception {
    long id = createTicket(requester, createCategory(team, false), "Audit my ticket");
    assign(id, supervisor, agent);
    assign(id, supervisor, supervisor);
    assign(id, supervisor, agent);
    act(id, "start", agent);

    logs("entityType=TICKET&entityId=" + id + "&sortDir=asc")
        .andExpect(jsonPath("$.items[*].action").value(contains(
            "TICKET_ASSIGNED", "TICKET_REASSIGNED", "TICKET_REASSIGNED", "TICKET_STATUS_CHANGED")))
        .andExpect(jsonPath("$.items[0].actorId").value(supervisor.getId()))
        .andExpect(jsonPath("$.items[3].actorId").value(agent.getId()));
  }

  @Test
  void adminChanges_areRecorded() throws Exception {
    String user = "/api/admin/users/" + requester.getId();
    call(HttpMethod.POST, user + "/roles", admin, "{\"roleCode\": \"AGENT\"}").andExpect(status().isOk());
    call(HttpMethod.PUT, user + "/roles", admin, "{\"roleCodes\": [\"REQUESTER\"]}").andExpect(status().isOk())
        .andExpect(jsonPath("$.roles").value(contains("REQUESTER")));
    call(HttpMethod.PATCH, user + "/status?active=false", admin, null).andExpect(status().isOk());
    call(HttpMethod.PATCH, user + "/status?active=true", admin, null).andExpect(status().isOk());
    call(HttpMethod.PUT, "/api/admin/teams/" + team.getId(), admin,
        "{\"code\": \"%s\", \"name\": \"Renamed\"}".formatted(team.getCode())).andExpect(status().isOk());
    call(HttpMethod.PATCH, "/api/admin/teams/%d/members/%d/status?active=false".formatted(team.getId(), agent.getId()),
        admin, null).andExpect(status().isNoContent());
    long categoryId = read(call(HttpMethod.POST, "/api/categories", admin, """
        {"supportTeamId": %d, "code": "AUD%d", "name": "Audited", "requiresApproval": true}
        """.formatted(team.getId(), next())).andExpect(status().isCreated())
        .andExpect(jsonPath("$.requiresApproval").value(true)), "$.id");
    call(HttpMethod.PUT, "/api/categories/" + categoryId, admin, """
        {"supportTeamId": %d, "code": "AUD%d", "name": "Audited"}
        """.formatted(team.getId(), next())).andExpect(status().isOk())
        .andExpect(jsonPath("$.requiresApproval").value(true));

    logs("actorId=" + admin.getId() + "&sortDir=asc").andExpect(jsonPath("$.items[*].action").value(contains(
        "USER_ROLE_CHANGED", "USER_ROLE_CHANGED", "USER_DEACTIVATED", "USER_ACTIVATED", "SUPPORT_TEAM_CHANGED",
        "SUPPORT_TEAM_CHANGED", "CATEGORY_CREATED", "CATEGORY_UPDATED")));
  }

  @Test
  void admin_cannotRemoveOwnAdminRole() throws Exception {
    call(HttpMethod.PUT, "/api/admin/users/" + admin.getId() + "/roles", admin, "{\"roleCodes\": [\"AGENT\"]}")
        .andExpect(status().isBadRequest());
  }

  @Test
  void auditLog_isRolledBackWithTheChange() throws Exception {
    new TransactionTemplate(transactionManager).executeWithoutResult(transaction -> {
      auditService.record(AuditAction.CATEGORY_UPDATED, "rolled-back");
      transaction.setRollbackOnly();
    });
    logs("entityId=rolled-back").andExpect(jsonPath("$.items", hasSize(0)));

    assertThatThrownBy(() -> auditService.record(AuditAction.CATEGORY_UPDATED, 1))
        .isInstanceOf(IllegalTransactionStateException.class);
  }

  @Test
  void auditLogs_areReadOnlyAndForAdmins() throws Exception {
    for (User user : new User[] { requester, agent, supervisor }) {
      getAs("/api/admin/audit-logs", user).andExpect(status().isForbidden());
    }
    call(HttpMethod.DELETE, "/api/admin/audit-logs", admin, null).andExpect(status().isMethodNotAllowed());
    call(HttpMethod.PUT, "/api/admin/audit-logs/1", admin, "{}").andExpect(status().isNotFound());
  }

  private ResultActions logs(String query) throws Exception {
    return getAs("/api/admin/audit-logs?" + query, admin).andExpect(status().isOk());
  }

  private ResultActions login(String username, String password) throws Exception {
    return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\": \"%s\", \"password\": \"%s\"}".formatted(username, password)));
  }
}
