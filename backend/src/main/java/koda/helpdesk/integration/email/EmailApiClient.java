package koda.helpdesk.integration.email;

import java.net.http.HttpClient;
import java.util.List;

import org.springframework.core.retry.RetryException;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import koda.helpdesk.config.EmailProperties;

/** Client of the external email API (request format of https://resend.com/docs/api-reference/emails). */
@Component
public class EmailApiClient {

  private static final int TOO_MANY_REQUESTS = 429;

  private final EmailProperties properties;
  private final RestClient restClient;
  private final RetryTemplate retryTemplate;

  public EmailApiClient(EmailProperties properties) {
    this.properties = properties;

    JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
        HttpClient.newBuilder().connectTimeout(properties.connectTimeout()).build());
    requestFactory.setReadTimeout(properties.readTimeout());
    this.restClient = RestClient.builder().requestFactory(requestFactory).build();

    this.retryTemplate = new RetryTemplate(RetryPolicy.builder()
        .maxRetries(properties.maxRetries())
        .delay(properties.retryDelay())
        .multiplier(2)
        .includes(EmailApiException.Temporary.class)
        .build());
  }

  /** @throws EmailApiException when the API refuses the email or keeps failing */
  public SendEmailResponse send(EmailMessage message) {
    try {
      return retryTemplate.execute(() -> post(message));
    } catch (RetryException ex) {
      if (ex.getCause() instanceof EmailApiException failure) {
        throw failure;
      }
      throw new EmailApiException("Email API call failed");
    }
  }

  private SendEmailResponse post(EmailMessage message) {
    try {
      return restClient.post()
          .uri(properties.baseUrl() + "/emails")
          .headers(headers -> headers.setBearerAuth(properties.apiKey()))
          .header("Idempotency-Key", message.idempotencyKey())
          .contentType(MediaType.APPLICATION_JSON)
          .body(new SendEmailRequest(
              properties.from(), List.of(message.to()), message.subject(), message.text()))
          .retrieve()
          .onStatus(HttpStatusCode::isError, (request, response) -> {
            HttpStatusCode status = response.getStatusCode();
            String error = "Email API answered with status " + status.value();
            throw status.is5xxServerError() || status.value() == TOO_MANY_REQUESTS
                ? new EmailApiException.Temporary(error)
                : new EmailApiException(error);
          })
          .body(SendEmailResponse.class);
    } catch (ResourceAccessException ex) {
      throw new EmailApiException.Temporary("Email API is unreachable or timed out");
    } catch (RestClientException ex) {
      throw new EmailApiException("Email API sent an unreadable response");
    }
  }
}
