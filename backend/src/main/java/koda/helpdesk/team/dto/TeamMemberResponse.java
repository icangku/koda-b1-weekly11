package koda.helpdesk.team.dto;

import koda.helpdesk.team.entity.SupportTeamMember;
import koda.helpdesk.team.model.TeamMemberRole;

public record TeamMemberResponse(
    Long userId,
    String username,
    String fullName,
    TeamMemberRole memberRole,
    Boolean isActive) {

  public static TeamMemberResponse from(SupportTeamMember member) {
    return new TeamMemberResponse(
        member.getUser().getId(),
        member.getUser().getUsername(),
        member.getUser().getFullName(),
        member.getMemberRole(),
        member.getIsActive());
  }
}
