package koda.helpdesk.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import jakarta.servlet.http.Cookie;
import koda.helpdesk.IntegrationTest;
import koda.helpdesk.user.entity.User;

public class AuthSecurityTest extends IntegrationTest {
  private static final String COOKIE = "kodadesk_token";

  private ResultActions login(User user, Cookie... cookies) throws Exception {
    var request = post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\": \"%s\", \"password\": \"%s\"}".formatted(user.getUsername(), PASSWORD));
    if (cookies.length > 0) {
      request.cookie(cookies);
    }
    return mockMvc.perform(request);
  }

  @Test
  void login_shouldSetCookieThatScriptsCannotRead_andThatAuthenticates() throws Exception {
    User user = createUser("REQUESTER");
    Cookie token = login(user)
        .andExpect(status().isOk())
        .andExpect(cookie().httpOnly(COOKIE, true))
        .andExpect(cookie().sameSite(COOKIE, "Strict"))
        .andExpect(cookie().path(COOKIE, "/api"))
        .andExpect(cookie().maxAge(COOKIE, 3600))
        .andReturn().getResponse().getCookie(COOKIE);

    mockMvc.perform(get("/api/auth/me").cookie(token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.username").value(user.getUsername()));
  }

  @Test
  void outdatedCookie_shouldBeRefused_butAllowLoginAndLogout() throws Exception {
    Cookie outdated = new Cookie(COOKIE, "outdated");
    mockMvc.perform(get("/api/auth/me").cookie(outdated)).andExpect(status().isUnauthorized());
    login(createUser("REQUESTER"), outdated).andExpect(status().isOk());
    mockMvc.perform(post("/api/auth/logout").cookie(outdated))
        .andExpect(status().isNoContent())
        .andExpect(cookie().maxAge(COOKIE, 0));
  }

  @Test
  void requestFromUnknownOrigin_shouldBeRefusedDespiteCookie() throws Exception {
    Cookie token = login(createUser("REQUESTER")).andReturn().getResponse().getCookie(COOKIE);
    mockMvc.perform(post("/api/tickets/1/comments").cookie(token)
        .header("Origin", "https://evil.example")
        .contentType(MediaType.TEXT_PLAIN).content("{}"))
        .andExpect(status().isForbidden());
    mockMvc.perform(post("/api/auth/logout").header("Origin", "https://evil.example"))
        .andExpect(status().isForbidden());
  }

  @Test
  void getMe_withoutToken_shouldReturn401() throws Exception {
    mockMvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
  }

  @Test
  void getTickets_withoutToken_shouldReturn401() throws Exception {
    mockMvc.perform(get("/api/tickets"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void invalidToken_shouldReturn401ThatTheFrontendCanRead() throws Exception {
    mockMvc.perform(get("/api/auth/me")
        .header("Origin", "http://localhost:5173")
        .header("Authorization", "Bearer invalid"))
        .andExpect(status().isUnauthorized())
        .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
  }
}
