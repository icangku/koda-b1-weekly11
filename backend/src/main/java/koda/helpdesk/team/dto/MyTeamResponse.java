package koda.helpdesk.team.dto;

import koda.helpdesk.team.entity.SupportTeamMember;
import koda.helpdesk.team.model.TeamMemberRole;

public record MyTeamResponse(
    Long id,
    String name,
    Boolean isActive,
    TeamMemberRole memberRole) {

  public static MyTeamResponse from(SupportTeamMember member) {
    return new MyTeamResponse(
        member.getSupportTeam().getId(),
        member.getSupportTeam().getName(),
        member.getSupportTeam().getIsActive(),
        member.getMemberRole());
  }
}
