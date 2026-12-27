package koda.helpdesk.common.dto;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Page of results with the same shape as TicketPageResponse; pages start at 1. */
public record PageResponse<T>(
    List<T> items,
    int page,
    int size,
    long totalItems,
    int totalPages) {

  private static final int DEFAULT_SIZE = 10;
  private static final int MAX_SIZE = 50;

  public static <E, T> PageResponse<T> from(Page<E> page, Function<E, T> mapper) {
    return new PageResponse<>(
        page.getContent().stream().map(mapper).toList(),
        page.getNumber() + 1,
        page.getSize(),
        page.getTotalElements(),
        page.getTotalPages());
  }

  /** Turns 1-based request parameters into a bounded page request. */
  public static Pageable pageable(int page, int size, Sort sort) {
    int safeSize = size <= 0 ? DEFAULT_SIZE : Math.min(size, MAX_SIZE);
    return PageRequest.of(Math.max(page, 1) - 1, safeSize, sort);
  }
}
