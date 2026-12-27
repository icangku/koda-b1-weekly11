package koda.helpdesk.integration.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.sun.net.httpserver.HttpServer;

import koda.helpdesk.config.EmailProperties;

/** Runs against a local server instead of the real email API. */
class EmailApiClientTest {

  private static final EmailMessage MESSAGE = new EmailMessage("event-1", "budi@example.test", "Subject", "Text");

  private record Received(String authorization, String idempotencyKey, String body) {
  }

  private final List<Received> requests = new CopyOnWriteArrayList<>();
  private HttpServer server;
  private int[] statuses;
  private volatile long responseDelayMs;

  @BeforeEach
  void startServer() throws Exception {
    server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
    server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
    server.createContext("/emails", exchange -> {
      requests.add(new Received(
          exchange.getRequestHeaders().getFirst("Authorization"),
          exchange.getRequestHeaders().getFirst("Idempotency-Key"),
          new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)));
      int status = statuses[Math.min(requests.size(), statuses.length) - 1];
      if (responseDelayMs > 0) {
        try {
          Thread.sleep(responseDelayMs);
        } catch (InterruptedException ex) {
          Thread.currentThread().interrupt();
        }
      }
      byte[] body = (status == 200 ? "{\"id\": \"mail-1\"}" : "{\"message\": \"leaked secret-key\"}").getBytes();
      exchange.getResponseHeaders().add("Content-Type", "application/json");
      exchange.sendResponseHeaders(status, body.length);
      exchange.getResponseBody().write(body);
      exchange.close();
    });
    server.start();
  }

  @AfterEach
  void stopServer() {
    server.stop(0);
  }

  @Test
  void success_sendsTheRequestOnce() {
    statuses = new int[] { 200 };

    assertThat(client().send(MESSAGE).id()).isEqualTo("mail-1");

    assertThat(requests).hasSize(1);
    assertThat(requests.getFirst().authorization()).isEqualTo("Bearer secret-key");
    assertThat(requests.getFirst().body()).contains("budi@example.test", "Subject", "KodaDesk <a@b.test>");
  }

  @Test
  void temporaryFailure_isRetriedWithTheSameKey() {
    statuses = new int[] { 503, 429, 200 };

    assertThat(client().send(MESSAGE).id()).isEqualTo("mail-1");

    assertThat(requests).hasSize(3).allMatch(request -> request.idempotencyKey().equals("event-1"));
  }

  @Test
  void lastingFailure_stopsAfterTheLimitWithoutLeakingSecrets() {
    statuses = new int[] { 500 };

    assertThatThrownBy(() -> client().send(MESSAGE))
        .isInstanceOf(EmailApiException.class)
        .hasMessageContaining("500")
        .hasMessageNotContaining("secret-key");
    assertThat(requests).hasSize(3);
  }

  @Test
  void refusedRequest_isNotRetried() {
    statuses = new int[] { 422 };

    assertThatThrownBy(() -> client().send(MESSAGE)).isInstanceOf(EmailApiException.class);
    assertThat(requests).hasSize(1);
  }

  @Test
  void timeout_isRetriedAndFails() {
    statuses = new int[] { 200 };
    responseDelayMs = 1500;

    assertThatThrownBy(() -> client().send(MESSAGE))
        .isInstanceOf(EmailApiException.Temporary.class)
        .hasMessageContaining("timed out");
    assertThat(requests).hasSize(3);
  }

  @Test
  void unreachableServer_fails() {
    server.stop(0);
    assertThatThrownBy(() -> client().send(MESSAGE)).isInstanceOf(EmailApiException.Temporary.class);
  }

  @Test
  void properties_doNotPrintTheApiKey() {
    assertThat(properties().toString()).doesNotContain("secret-key");
  }

  private EmailApiClient client() {
    return new EmailApiClient(properties());
  }

  private EmailProperties properties() {
    return new EmailProperties(true, "http://localhost:" + server.getAddress().getPort(), "secret-key",
        "KodaDesk <a@b.test>", Duration.ofMillis(500), Duration.ofMillis(400), 2, Duration.ofMillis(20));
  }
}
