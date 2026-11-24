"use client";

import { SavedTeamsModal } from "@/components/saved-teams-modal";
import { TeamLeaveDialog } from "@/components/team-leave-dialog";
import { TeamNameDialog } from "@/components/team-name-dialog";
import { leaveChoices } from "@/features/teams/editor";
import type { OpenTeam } from "@/features/teams/types";
import type { UseTeamLibraryResult } from "@/features/teams/use-team-library";

export type ArenaDialogsProps = {
  library: UseTeamLibraryResult;
  openTeam: OpenTeam | null;
  allyCount: number;
};

export function ArenaDialogs({ library, openTeam, allyCount }: ArenaDialogsProps) {
  return (
    <>
      <SavedTeamsModal
        open={library.panelOpen}
        teams={library.savedTeams}
        loading={library.teamsLoading}
        openTeamId={openTeam?.id ?? null}
        busy={library.busy}
        onClose={library.closeDrawer}
        onOpen={library.askOpen}
        onDelete={library.deleteNamed}
        onRename={library.renameNamedTeam}
        onDuplicate={library.duplicateNamedTeam}
        onShare={(team) => void library.shareSavedTeam(team)}
      />
      <TeamLeaveDialog
        open={library.pendingLeave !== null}
        intent={library.pendingLeave?.intent ?? "new"}
        targetTeamName={
          library.pendingLeave?.intent === "open" ? library.pendingLeave.team.name : undefined
        }
        choices={library.pendingLeave ? leaveChoices(library.status, allyCount) : []}
        busy={library.busy}
        error={library.leaveError}
        onChoice={(choice) => void library.chooseLeave(choice)}
      />
      {library.nameRequest ? (
        <TeamNameDialog
          key={`${library.nameRequest.purpose}-${library.suggestedName ?? ""}`}
          open
          title={library.nameRequest.purpose === "copy" ? "SALVAR CÓPIA" : "NOME DO TIME"}
          initialName={
            library.nameRequest.purpose === "save" ? (library.suggestedName ?? "") : ""
          }
          busy={library.busy}
          error={library.nameError}
          onConfirm={(value) => void library.submitName(value)}
          onCancel={library.cancelName}
        />
      ) : null}
    </>
  );
}
