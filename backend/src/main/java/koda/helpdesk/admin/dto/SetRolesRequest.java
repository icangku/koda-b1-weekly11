package koda.helpdesk.admin.dto;

import java.util.Set;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

public record SetRolesRequest(
    @NotEmpty(message = "At least one role is required") Set<@NotBlank(message = "Role code is required") String> roleCodes) {
}
