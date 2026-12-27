package koda.helpdesk.report.controller;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneOffset;

import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/** Response headers shared by the CSV reports. */
final class CsvResponse {

  private CsvResponse() {
  }

  static ResponseEntity<StreamingResponseBody> attachment(String name, StreamingResponseBody body) {
    ContentDisposition disposition = ContentDisposition.attachment()
        .filename(name + "-" + LocalDate.now(ZoneOffset.UTC) + ".csv")
        .build();
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
        .cacheControl(CacheControl.noStore())
        .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
        .body(body);
  }
}
