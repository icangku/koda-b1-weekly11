package koda.helpdesk.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import koda.helpdesk.IntegrationTest;
import koda.helpdesk.category.entity.Category;
import koda.helpdesk.integration.email.EmailApiException;
import koda.helpdesk.notification.repository.NotificationRepository;
import koda.helpdesk.ticket.dto.CreateTicketRequest;
import koda.helpdesk.ticket.model.TicketPriority;
import koda.helpdesk.ticket.model.TicketType;
import koda.helpdesk.ticket.service.TicketService;
import koda.helpdesk.user.entity.User;

class NotificationTest extends IntegrationTest {

  @Autowired
  private TicketService ticketService;
  @Autowired
  private NotificationRepository notificationRepository;
  @Autowired
  private PlatformTransactionManager transactionManager;

  private User requester;
  private User agent;
  private User supervisor;
  private Category category;

  @BeforeEach
  void setUp() {
    requester = createUser("REQUESTER");
    agent = createUser("AGENT");
    supervisor = createUser("SUPERVISOR");
    category = createCategory(createTeam(supervisor, agent), false);
  }

  @Test
  void ticketLifecycle_notifiesThePeopleInvolved() throws Exception {
    long id = createTicket(requester, category, "Broken printer");
    assign(id, supervisor, agent).andExpect(status().isOk());
    act(id, "start", agent).andExpect(status().isOk());
    call(HttpMethod.POST, "/api/tickets/" + id + "/comments", agent, "{\"content\": \"Internal\", \"isInternal\": true}");
    call(HttpMethod.POST, "/api/tickets/" + id + "/comments", agent, "{\"content\": \"Public\"}");
    act(id, "resolve", agent).andExpect(status().isOk());
    act(id, "reopen", requester).andExpect(status().isOk());

    getAs("/api/notifications", requester).andExpect(jsonPath("$.items[*].type")
        .value(contains("TICKET_RESOLVED", "NEW_PUBLIC_REPLY", "TICKET_STATUS_CHANGED", "TICKET_CREATED")));
    getAs("/api/notifications", agent).andExpect(jsonPath("$.items[*].type")
        .value(contains("TICKET_REOPENED", "TICKET_ASSIGNED")));
  }

  @Test
  void approval_notifiesSupervisorAndRequester() throws Exception {
    category.setRequiresApproval(true);
    categoryRepository.save(category);
    long id = createTicket(requester, category, "New laptop");
    getAs("/api/notifications", supervisor)
        .andExpect(jsonPath("$.items[*].type").value(contains("APPROVAL_REQUESTED")));

    long approvalId = read(getAs("/api/tickets/" + id, requester), "$.approval.id");
    call(HttpMethod.POST, "/api/approvals/" + approvalId + "/approve", supervisor, "{\"version\": 0}");
    getAs("/api/notifications", requester).andExpect(jsonPath("$.items[0].type").value("APPROVAL_APPROVED"));
  }

  @Test
  void rolledBackChange_notifiesNobody() {
    CreateTicketRequest request = new CreateTicketRequest(
        "Never saved", "This ticket is rolled back", category.getId(), TicketType.INCIDENT, TicketPriority.LOW);

    new TransactionTemplate(transactionManager).executeWithoutResult(transaction -> {
      ticketService.create(request, requester.getUsername());
      transaction.setRollbackOnly();
    });
    assertThat(notificationRepository.countByUserIdAndIsReadFalse(requester.getId())).isZero();

    ticketService.create(request, requester.getUsername());
    assertThat(notificationRepository.countByUserIdAndIsReadFalse(requester.getId())).isOne();
  }

  @Test
  void assignAndResolve_sendEmail() throws Exception {
    long id = createTicket(requester, category, "Broken screen");
    assign(id, supervisor, agent);
    verify(emailApiClient, timeout(5000)).send(argThat(email -> email.to().equals(agent.getEmail())));

    act(id, "start", agent);
    act(id, "resolve", agent);
    verify(emailApiClient, timeout(5000)).send(argThat(email -> email.to().equals(requester.getEmail())
        && email.subject().contains("Resolved")));
  }

  @Test
  void failingEmailApi_keepsTheTicketChange() throws Exception {
    when(emailApiClient.send(any())).thenThrow(new EmailApiException("Email API answered with status 500"));
    long id = createTicket(requester, category, "Broken mouse");

    assign(id, supervisor, agent).andExpect(status().isOk());

    verify(emailApiClient, timeout(5000)).send(any());
    getAs("/api/tickets/" + id, requester).andExpect(jsonPath("$.assigneeId").value(agent.getId()));
    getAs("/api/notifications", agent).andExpect(jsonPath("$.items", hasSize(1)));
  }

  @Test
  void createdTicket_sendsNoEmail() throws Exception {
    createTicket(requester, category, "No email for this");
    verify(emailApiClient, after(300).never()).send(any());
    verify(emailApiClient, never()).send(any());
  }

  @Test
  void read_onlyOwnNotifications() throws Exception {
    createTicket(requester, category, "First ticket");
    createTicket(requester, category, "Second ticket");
    getAs("/api/notifications/unread-count", requester).andExpect(jsonPath("$.*").value(contains(2)));
    long id = read(getAs("/api/notifications", requester), "$.items[0].id");

    call(HttpMethod.PATCH, "/api/notifications/" + id + "/read", agent, null).andExpect(status().isNotFound());
    call(HttpMethod.PATCH, "/api/notifications/read-all", agent, null).andExpect(status().is2xxSuccessful());
    getAs("/api/notifications/unread-count", requester).andExpect(jsonPath("$.*").value(contains(2)));

    String first = call(HttpMethod.PATCH, "/api/notifications/" + id + "/read", requester, null)
        .andExpect(status().isOk()).andExpect(jsonPath("$.isRead").value(true)).andReturn().getResponse()
        .getContentAsString();
    assertThat(first).contains("readAt");
    getAs("/api/notifications?unreadOnly=true", requester).andExpect(jsonPath("$.items", hasSize(1)));

    call(HttpMethod.PATCH, "/api/notifications/read-all", requester, null).andExpect(status().is2xxSuccessful());
    getAs("/api/notifications/unread-count", requester).andExpect(jsonPath("$.*").value(contains(0)));
  }
}
