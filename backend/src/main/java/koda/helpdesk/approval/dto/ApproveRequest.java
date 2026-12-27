package koda.helpdesk.approval.dto;

import jakarta.validation.constraints.NotNull;

public record ApproveRequest(
    @NotNull(message = "Approval version is required") Long version) {
}
