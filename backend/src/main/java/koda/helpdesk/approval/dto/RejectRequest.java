package koda.helpdesk.approval.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RejectRequest(
    @NotNull(message = "Approval version is required") Long version,
    @NotBlank(message = "Rejection reason is required") @Size(max = 1000, message = "Rejection reason must not exceed 1000 characters") String reason) {
}
