package koda.helpdesk.exception;

/** The request lost against a change that was already saved (HTTP 409). */
public class ConflictException extends RuntimeException {
  private final String code;

  public ConflictException(String code, String message) {
    super(message);
    this.code = code;
  }

  public String getCode() {
    return code;
  }
}
