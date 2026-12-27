package koda.helpdesk;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import koda.helpdesk.category.entity.Category;
import koda.helpdesk.category.repository.CategoryRepository;
import koda.helpdesk.integration.email.EmailApiClient;
import koda.helpdesk.security.service.JwtService;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.team.entity.SupportTeamMember;
import koda.helpdesk.team.model.TeamMemberRole;
import koda.helpdesk.team.repository.SupportTeamMemberRepository;
import koda.helpdesk.team.repository.SupportTeamRepository;
import koda.helpdesk.user.entity.Role;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.entity.UserRole;
import koda.helpdesk.user.entity.UserRoleId;
import koda.helpdesk.user.repository.RoleRepository;
import koda.helpdesk.user.repository.UserRepository;

/**
 * Starts the whole application on a real PostgreSQL. The database is shared by
 * all tests, so every test creates its own users, teams and tickets.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

  protected static final String PASSWORD = "Password123!";

  private static final AtomicLong SEQUENCE = new AtomicLong();
  private static final EmbeddedPostgres POSTGRES = startPostgres();

  @Autowired
  protected MockMvc mockMvc;
  @Autowired
  protected UserRepository userRepository;
  @Autowired
  protected CategoryRepository categoryRepository;
  @Autowired
  private RoleRepository roleRepository;
  @Autowired
  private SupportTeamRepository teamRepository;
  @Autowired
  private SupportTeamMemberRepository memberRepository;
  @Autowired
  private PasswordEncoder passwordEncoder;
  @Autowired
  private JwtService jwtService;

  /** No test calls the real email API. */
  @MockitoBean
  protected EmailApiClient emailApiClient;

  private static EmbeddedPostgres startPostgres() {
    try {
      return EmbeddedPostgres.start();
    } catch (IOException ex) {
      throw new UncheckedIOException(ex);
    }
  }

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
    registry.add("spring.datasource.username", () -> "postgres");
    registry.add("spring.datasource.password", () -> "");
    registry.add("app.jwt.issuer", () -> "test-issuer");
    registry.add("app.jwt.audience", () -> "test-audience");
    registry.add("app.jwt.secret", () -> "test-secret-with-at-least-32-characters");
    registry.add("app.jwt.expiration-seconds", () -> "3600");
    registry.add("app.email.enabled", () -> "true");
  }

  // --- Test data ---
  protected static long next() {
    return SEQUENCE.incrementAndGet();
  }

  protected User createUser(String roleCode) {
    long n = next();
    User user = userRepository.save(User.builder()
        .username(roleCode.toLowerCase() + n)
        .employeeNumber("T-" + n)
        .fullName(roleCode + " " + n)
        .email("user" + n + "@example.test")
        .passwordHash(passwordEncoder.encode(PASSWORD))
        .build());
    Role role = roleRepository.findByCode(roleCode).orElseThrow();
    user.getUserRoles().add(UserRole.builder()
        .id(new UserRoleId(user.getId(), role.getId())).user(user).role(role).build());
    userRepository.saveAndFlush(user);
    return userRepository.findByUsername(user.getUsername()).orElseThrow();
  }

  protected SupportTeam createTeam(User supervisor, User agent) {
    long n = next();
    SupportTeam team = teamRepository.save(SupportTeam.builder().code("TEAM" + n).name("Team " + n).build());
    addMember(team, supervisor, TeamMemberRole.SUPERVISOR);
    addMember(team, agent, TeamMemberRole.AGENT);
    return team;
  }

  protected void addMember(SupportTeam team, User user, TeamMemberRole role) {
    memberRepository.save(SupportTeamMember.builder().supportTeam(team).user(user).memberRole(role).build());
  }

  protected Category createCategory(SupportTeam team, boolean requiresApproval) {
    long n = next();
    return categoryRepository.save(Category.builder()
        .supportTeam(team).code("CAT" + n).name("Category " + n).requiresApproval(requiresApproval).build());
  }

  /** @return id of the new ticket */
  protected long createTicket(User requester, Category category, String title) throws Exception {
    return read(call(HttpMethod.POST, "/api/tickets", requester, """
        {"title": "%s", "description": "Description of the ticket", "categoryId": %d,
         "ticketType": "SERVICE_REQUEST", "priority": "HIGH"}
        """.formatted(title, category.getId())), "$.id");
  }

  // --- Requests ---
  protected String token(User user) {
    List<String> roles = user.getUserRoles().stream().map(ur -> ur.getRole().getCode()).toList();
    return jwtService.generateToken(user, roles);
  }

  protected ResultActions call(HttpMethod method, String url, User user, String json) throws Exception {
    MockHttpServletRequestBuilder builder = request(method, url).header("Authorization", "Bearer " + token(user));
    if (json != null) {
      builder.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return mockMvc.perform(builder);
  }

  protected ResultActions getAs(String url, User user) throws Exception {
    return call(HttpMethod.GET, url, user, null);
  }

  /** Calls a ticket action with the current version of the ticket. */
  protected ResultActions act(long ticketId, String action, User user) throws Exception {
    return call(HttpMethod.POST, "/api/tickets/" + ticketId + "/" + action, user,
        "{\"version\": %d, \"reason\": \"Test reason\"}".formatted(ticketVersion(ticketId, user)));
  }

  protected ResultActions assign(long ticketId, User supervisor, User assignee) throws Exception {
    return call(HttpMethod.POST, "/api/tickets/" + ticketId + "/assign", supervisor,
        "{\"version\": %d, \"assigneeId\": %d}".formatted(ticketVersion(ticketId, supervisor), assignee.getId()));
  }

  private long ticketVersion(long ticketId, User user) throws Exception {
    return read(getAs("/api/tickets/" + ticketId, user), "$.version");
  }

  protected static long read(ResultActions result, String path) throws Exception {
    return ((Number) JsonPath.read(result.andReturn().getResponse().getContentAsString(), path)).longValue();
  }
}
