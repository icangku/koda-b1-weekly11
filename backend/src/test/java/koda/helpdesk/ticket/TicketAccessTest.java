package koda.helpdesk.ticket;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Base64;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

import koda.helpdesk.IntegrationTest;
import koda.helpdesk.category.entity.Category;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.user.entity.User;

class TicketAccessTest extends IntegrationTest {

  private static final byte[] PNG = Base64.getDecoder().decode(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

  private User requester;
  private User stranger;
  private User agent;
  private User supervisor;
  private SupportTeam team;
  private Category category;
  private long ticketId;

  @BeforeEach
  void setUp() throws Exception {
    requester = createUser("REQUESTER");
    stranger = createUser("REQUESTER");
    agent = createUser("AGENT");
    supervisor = createUser("SUPERVISOR");
    team = createTeam(supervisor, agent);
    category = createCategory(team, false);
    ticketId = createTicket(requester, category, "Private ticket");
  }

  @Test
  void stranger_cannotReachTicketData() throws Exception {
    String ticket = "/api/tickets/" + ticketId;
    getAs(ticket, stranger).andExpect(status().isForbidden());
    getAs(ticket + "/comments", stranger).andExpect(status().isForbidden());
    getAs(ticket + "/histories", stranger).andExpect(status().isForbidden());
    getAs(ticket + "/attachments", stranger).andExpect(status().isForbidden());
    upload("photo.png", "image/png", PNG, stranger).andExpect(status().isForbidden());
    getAs("/api/tickets", stranger).andExpect(jsonPath("$.items", hasSize(0)));
  }

  @Test
  void attachments_acceptImagesAndRefuseTextFiles() throws Exception {
    long id = read(upload("photo.png", "image/png", PNG, requester).andExpect(status().isCreated()), "$.id");
    String download = "/api/tickets/%d/attachments/%d/download".formatted(ticketId, id);
    getAs(download, agent).andExpect(status().isOk());
    getAs(download, stranger).andExpect(status().isForbidden());

    upload("notes.txt", "text/plain", "plain text".getBytes(), requester).andExpect(status().isBadRequest());
    upload("photo.pdf", "application/pdf", PNG, requester).andExpect(status().isBadRequest());
  }

  @Test
  void outdatedVersion_isConflict() throws Exception {
    assign(ticketId, supervisor, agent).andExpect(status().isOk());

    call(HttpMethod.POST, "/api/tickets/" + ticketId + "/start", agent, "{\"version\": 0}")
        .andExpect(status().isConflict());
    call(HttpMethod.PUT, "/api/tickets/" + ticketId, requester, """
        {"title": "Changed title", "description": "Changed description", "categoryId": %d,
         "priority": "LOW", "status": "OPEN", "version": 0}
        """.formatted(category.getId())).andExpect(status().isConflict());
  }

  @Test
  void views_showOnlyTheChosenPartOfTheWork() throws Exception {
    long ownRequest = createTicket(supervisor, createCategory(createTeam(createUser("SUPERVISOR"), createUser("AGENT")),
        false), "Request to another team");
    assign(ticketId, supervisor, agent);
    long unassigned = createTicket(requester, category, "Waiting for an agent");

    getAs("/api/tickets", supervisor).andExpect(jsonPath("$.totalItems").value(3));
    getAs("/api/tickets?view=SUPERVISED", supervisor).andExpect(jsonPath("$.totalItems").value(2));
    getAs("/api/tickets?view=SUPERVISED&unassigned=true", supervisor)
        .andExpect(jsonPath("$.items[*].id").value((int) unassigned));
    getAs("/api/tickets?view=REQUESTED", supervisor).andExpect(jsonPath("$.items[*].id").value((int) ownRequest));
    getAs("/api/tickets?view=ASSIGNED", agent).andExpect(jsonPath("$.items[*].id").value((int) ticketId));
    getAs("/api/tickets?view=SUPERVISED", agent).andExpect(jsonPath("$.totalItems").value(0));
    getAs("/api/support-teams/mine", supervisor).andExpect(jsonPath("$[0].id").value(team.getId()))
        .andExpect(jsonPath("$[0].memberRole").value("SUPERVISOR"));
  }

  @Test
  void approvalFilter_separatesTicketsWithAndWithoutApproval() throws Exception {
    long pending = createTicket(requester, createCategory(team, true), "Needs approval");

    getAs("/api/tickets?approvalStatus=PENDING", requester).andExpect(jsonPath("$.items[*].id").value((int) pending));
    getAs("/api/tickets?approvalStatus=NOT_REQUIRED", requester)
        .andExpect(jsonPath("$.items[*].id").value((int) ticketId));
    getAs("/api/tickets?approvalStatus=APPROVED", requester).andExpect(jsonPath("$.totalItems").value(0));
  }

  @Test
  void teamMembers_areVisibleToTheSupervisor() throws Exception {
    String members = "/api/support-teams/" + team.getId() + "/members";
    getAs(members, supervisor).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
    getAs(members, createUser("ADMIN")).andExpect(status().isOk());
    getAs(members, agent).andExpect(status().isForbidden());
    getAs(members, requester).andExpect(status().isForbidden());
  }

  @Test
  void unknownUrlAndMissingFile_areClientErrors() throws Exception {
    getAs("/api/unknown", requester).andExpect(status().isNotFound());
    call(HttpMethod.PATCH, "/api/tickets/" + ticketId, requester, "{}").andExpect(status().isMethodNotAllowed());
  }

  private ResultActions upload(String name, String type, byte[] content, User user) throws Exception {
    return mockMvc.perform(multipart("/api/tickets/" + ticketId + "/attachments")
        .file(new MockMultipartFile("file", name, type, content))
        .header("Authorization", "Bearer " + token(user)));
  }
}
