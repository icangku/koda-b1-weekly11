package koda.helpdesk.approval;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import koda.helpdesk.IntegrationTest;
import koda.helpdesk.category.entity.Category;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.team.model.TeamMemberRole;
import koda.helpdesk.user.entity.User;

class ApprovalWorkflowTest extends IntegrationTest {

  private User requester;
  private User agent;
  private User supervisor;
  private SupportTeam team;
  private Category approvalCategory;
  private long ticketId;
  private long approvalId;

  @BeforeEach
  void createTicketThatNeedsApproval() throws Exception {
    requester = createUser("REQUESTER");
    agent = createUser("AGENT");
    supervisor = createUser("SUPERVISOR");
    team = createTeam(supervisor, agent);
    approvalCategory = createCategory(team, true);
    ticketId = createTicket(requester, approvalCategory, "Access to finance system");
    approvalId = read(getAs("/api/tickets/" + ticketId, requester), "$.approval.id");
  }

  @Test
  void ticketInApprovalCategory_isOpenWithPendingApproval() throws Exception {
    getAs("/api/tickets/" + ticketId, requester)
        .andExpect(jsonPath("$.status").value("OPEN"))
        .andExpect(jsonPath("$.approval.status").value("PENDING"));
    getAs("/api/tickets?search=finance&categoryId=" + approvalCategory.getId(), requester)
        .andExpect(jsonPath("$.items[0].approval.status").value("PENDING"));
  }

  @Test
  void ticketInOtherCategory_needsNoApproval() throws Exception {
    long id = createTicket(requester, createCategory(team, false), "Broken keyboard");

    getAs("/api/tickets/" + id, requester).andExpect(jsonPath("$.approval").isEmpty());
    assign(id, supervisor, agent).andExpect(status().isOk());
    act(id, "start", agent).andExpect(status().isOk());
  }

  @Test
  void start_isRefusedUntilApproved() throws Exception {
    assign(ticketId, supervisor, agent).andExpect(status().isOk());
    act(ticketId, "start", agent).andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("APPROVAL_REQUIRED"));

    approve(supervisor, 0).andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("APPROVED"))
        .andExpect(jsonPath("$.ticketStatus").value("OPEN"));

    act(ticketId, "start", agent).andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    getAs("/api/tickets/" + ticketId + "/histories", requester)
        .andExpect(jsonPath("$[*].action")
            .value(contains("CREATED", "APPROVAL_REQUESTED", "ASSIGNED", "APPROVAL_APPROVED", "STARTED")));
  }

  @Test
  void reject_keepsReasonAndTicketOpen() throws Exception {
    reject(supervisor, 0, "Not needed for this role").andExpect(status().isOk());

    getAs("/api/tickets/" + ticketId, requester)
        .andExpect(jsonPath("$.status").value("OPEN"))
        .andExpect(jsonPath("$.approval.status").value("REJECTED"))
        .andExpect(jsonPath("$.approval.rejectionReason").value("Not needed for this role"));
    assign(ticketId, supervisor, agent).andExpect(status().isOk());
    act(ticketId, "start", agent).andExpect(status().isBadRequest());
  }

  @Test
  void reject_withoutReason_isRefused() throws Exception {
    reject(supervisor, 0, "  ").andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
  }

  @Test
  void secondDecision_isConflict() throws Exception {
    approve(supervisor, 0).andExpect(status().isOk());

    reject(supervisor, 1, "Changed my mind").andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("APPROVAL_ALREADY_DECIDED"));
    getAs("/api/approvals/" + approvalId, supervisor).andExpect(jsonPath("$.status").value("APPROVED"));
  }

  @Test
  void outdatedVersion_isConflict() throws Exception {
    approve(supervisor, 7).andExpect(status().isConflict());
  }

  @Test
  void onlySupervisorOfTheTeam_canDecideAndView() throws Exception {
    User otherSupervisor = createUser("SUPERVISOR");
    createTeam(otherSupervisor, createUser("AGENT"));

    approve(otherSupervisor, 0).andExpect(status().isForbidden());
    getAs("/api/approvals/" + approvalId, otherSupervisor).andExpect(status().isForbidden());
    getAs("/api/approvals", otherSupervisor).andExpect(jsonPath("$.items", hasSize(0)));
    approve(agent, 0).andExpect(status().isForbidden());
    approve(requester, 0).andExpect(status().isForbidden());
    approve(createUser("ADMIN"), 0).andExpect(status().isForbidden());
  }

  @Test
  void supervisor_cannotDecideOnOwnRequest() throws Exception {
    long ownTicket = createTicket(supervisor, approvalCategory, "Laptop for myself");
    approvalId = read(getAs("/api/tickets/" + ownTicket, supervisor), "$.approval.id");

    approve(supervisor, 0).andExpect(status().isForbidden());
    reject(supervisor, 0, "No").andExpect(status().isForbidden());
  }

  @Test
  void cancelledTicket_isNoLongerWaitingForADecision() throws Exception {
    getAs("/api/approvals?status=PENDING", supervisor).andExpect(jsonPath("$.items", hasSize(1)));

    act(ticketId, "cancel", requester).andExpect(status().isOk());

    getAs("/api/approvals?status=PENDING", supervisor).andExpect(jsonPath("$.items", hasSize(0)));
    getAs("/api/approvals", supervisor).andExpect(jsonPath("$.items", hasSize(1)));
    approve(supervisor, 0).andExpect(status().isBadRequest());
  }

  @Test
  void category_isLockedOnceApprovalIsRequested() throws Exception {
    Category other = createCategory(team, false);
    update(ticketId, other).andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("CATEGORY_LOCKED"));
    update(ticketId, approvalCategory).andExpect(status().isOk());

    long plainTicket = createTicket(requester, other, "Move me to approval");
    update(plainTicket, approvalCategory).andExpect(status().isOk())
        .andExpect(jsonPath("$.approval.status").value("PENDING"));
  }

  @Test
  void categorySetting_doesNotChangeExistingTickets() throws Exception {
    approvalCategory.setRequiresApproval(false);
    categoryRepository.save(approvalCategory);

    assign(ticketId, supervisor, agent).andExpect(status().isOk());
    act(ticketId, "start", agent).andExpect(status().isBadRequest());
  }

  @Test
  void delete_isRefusedWithApproval_andKeepsNotificationsOtherwise() throws Exception {
    call(HttpMethod.DELETE, "/api/tickets/" + ticketId, requester, null).andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("TICKET_HAS_APPROVAL"));

    long plainTicket = createTicket(requester, createCategory(team, false), "Created by mistake");
    call(HttpMethod.DELETE, "/api/tickets/" + plainTicket, requester, null).andExpect(status().is2xxSuccessful());
    getAs("/api/notifications", requester).andExpect(jsonPath("$.totalItems").value(2))
        .andExpect(jsonPath("$.items[*].ticketId", hasItem((Object) null)));
  }

  @RepeatedTest(5)
  void simultaneousDecisions_onlyOneSucceeds() throws Exception {
    User secondSupervisor = createUser("SUPERVISOR");
    addMember(team, secondSupervisor, TeamMemberRole.SUPERVISOR);

    List<Integer> statuses = runTogether(
        () -> approve(supervisor, 0).andReturn().getResponse().getStatus(),
        () -> reject(secondSupervisor, 0, "No").andReturn().getResponse().getStatus());

    assertThat(statuses).containsExactlyInAnyOrder(200, 409);
  }

  @RepeatedTest(5)
  void decisionAndCancellation_neverApproveACancelledTicket() throws Exception {
    long version = read(getAs("/api/tickets/" + ticketId, requester), "$.version");
    List<Integer> statuses = runTogether(
        () -> approve(supervisor, 0).andReturn().getResponse().getStatus(),
        () -> call(HttpMethod.POST, "/api/tickets/" + ticketId + "/cancel", requester,
            "{\"version\": " + version + "}").andReturn().getResponse().getStatus());

    // Either the approval came first, or it was refused because the ticket was cancelled
    assertThat(statuses.get(0)).isIn(200, 400);
    assertThat(statuses.get(1)).isEqualTo(200);
    getAs("/api/approvals/" + approvalId, supervisor)
        .andExpect(jsonPath("$.status").value(statuses.get(0) == 200 ? "APPROVED" : "PENDING"));
  }

  private List<Integer> runTogether(Callable<Integer> first, Callable<Integer> second) throws Exception {
    CyclicBarrier barrier = new CyclicBarrier(2);
    try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
      Future<Integer> a = executor.submit(() -> { barrier.await(); return first.call(); });
      Future<Integer> b = executor.submit(() -> { barrier.await(); return second.call(); });
      return List.of(a.get(), b.get());
    }
  }

  private ResultActions approve(User user, long version) throws Exception {
    return call(HttpMethod.POST, "/api/approvals/" + approvalId + "/approve", user, "{\"version\": " + version + "}");
  }

  private ResultActions reject(User user, long version, String reason) throws Exception {
    return call(HttpMethod.POST, "/api/approvals/" + approvalId + "/reject", user,
        "{\"version\": %d, \"reason\": \"%s\"}".formatted(version, reason));
  }

  private ResultActions update(long id, Category category) throws Exception {
    return call(HttpMethod.PUT, "/api/tickets/" + id, requester, """
        {"title": "Changed title", "description": "Changed description", "categoryId": %d,
         "priority": "LOW", "status": "OPEN"}
        """.formatted(category.getId()));
  }
}
