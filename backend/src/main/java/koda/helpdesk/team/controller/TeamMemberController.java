package koda.helpdesk.team.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import koda.helpdesk.team.dto.MyTeamResponse;
import koda.helpdesk.team.dto.TeamMemberResponse;
import koda.helpdesk.team.service.TeamMemberService;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Tag(name = "Support Teams")
public class TeamMemberController {

  private final TeamMemberService teamMemberService;

  @GetMapping("/api/support-teams/mine")
  @Operation(summary = "List the teams I am an active member of")
  public ResponseEntity<List<MyTeamResponse>> getMyTeams(@AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(teamMemberService.getMyTeams(jwt.getSubject()));
  }

  @GetMapping("/api/support-teams/{teamId}/members")
  @Operation(summary = "List the members of a team (Admin and the team's supervisors)")
  public ResponseEntity<List<TeamMemberResponse>> getMembers(
      @PathVariable Long teamId,
      @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(teamMemberService.getMembers(teamId, jwt.getSubject()));
  }
}
