package koda.helpdesk.integration.email;

import java.util.List;

/** Request body of the email API. */
record SendEmailRequest(String from, List<String> to, String subject, String text) {
}
