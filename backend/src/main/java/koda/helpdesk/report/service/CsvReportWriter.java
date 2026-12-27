package koda.helpdesk.report.service;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.function.Function;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.apache.commons.csv.QuoteMode;
import org.springframework.stereotype.Component;

/** Writes a report batch by batch, holding only one batch in memory. */
@Component
public class CsvReportWriter {

  static final int BATCH_SIZE = 500;

  @FunctionalInterface
  public interface BatchReader<T> {
    List<T> read(int offset, int limit);
  }

  public <T> void write(OutputStream output, List<String> header, BatchReader<T> reader,
      Function<T, List<Object>> columns) throws IOException {
    CSVFormat format = CSVFormat.DEFAULT.builder()
        .setHeader(header.toArray(String[]::new))
        .setQuoteMode(QuoteMode.ALL)
        .get();
    CSVPrinter printer = new CSVPrinter(
        new BufferedWriter(new OutputStreamWriter(output, StandardCharsets.UTF_8)), format);

    List<T> batch;
    int offset = 0;
    do {
      batch = reader.read(offset, BATCH_SIZE);
      for (T row : batch) {
        printer.printRecord(columns.apply(row).stream().map(this::toSafeCell).toList());
      }
      printer.flush();
      offset += BATCH_SIZE;
    } while (batch.size() == BATCH_SIZE);
  }

  /** A leading apostrophe stops spreadsheets from running user text as a formula. */
  private String toSafeCell(Object value) {
    if (value == null) {
      return "";
    }
    String text = value.toString();
    return !text.isEmpty() && "=+-@\t\r\n".indexOf(text.charAt(0)) >= 0 ? "'" + text : text;
  }
}
