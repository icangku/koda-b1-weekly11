package koda.helpdesk.integration.email;

/** Failed call to the email API. The message never holds the response body or the API key. */
public class EmailApiException extends RuntimeException {

  public EmailApiException(String message) {
    super(message);
  }

  /** A failure that may pass, such as a timeout or an unavailable service. */
  public static class Temporary extends EmailApiException {
    public Temporary(String message) {
      super(message);
    }
  }
}
