import FineForm from "@/components/fines/add-fine";
import MultipleFineForm from "@/components/fines/add-mulitple-fines";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getFines } from "@/server/actions/get-fines";
import { getPlayers } from "@/server/actions/get-players";
import { getTeamPlayers } from "@/server/actions/get-team-players";
import { getSeasonOptions } from "@/server/actions/get-season-options";
import { Suspense } from "react";
import { getActiveTeamId } from "@/lib/permissions";

export default async function AddFine() {

    const activeTeamId = await getActiveTeamId();

    // Only the active team's players can be fined from here; fall back to
    // everyone when no team is selected.
    const [playersData, finesData, seasons] = await Promise.all([
      activeTeamId ? getTeamPlayers(activeTeamId) : getPlayers(),
      getFines(),
      getSeasonOptions(),
    ]);

    if (!playersData || ('error' in playersData)) {
        return (
            <div className="flex h-full w-full items-center justify-center mt-22 px-2">
                <p className="text-red-500">No players found</p>
            </div>
        );
    }

    if (!finesData || ('error' in finesData)) {
        return (
            <div className="flex h-full w-full items-center justify-center mt-22 px-2">
                <p className="text-red-500">No fines found</p>
            </div>
        );
    }

    const players = playersData
      .map((player) => ({
        id: player.id,
        name: player.name,
        nickname: player.nickname,
        createdAt: "createdAt" in player && player.createdAt ? new Date(player.createdAt) : new Date(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const fines = finesData.map((fine) => ({
        ...fine,
        createdAt: fine.createdAt ? new Date(fine.createdAt) : new Date(),
    }));

  
//
    

  return (
    <div className="flex w-full justify-center mt-20 px-2 pb-8">
      <Tabs defaultValue="single-fine" className="w-full max-w-xl">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="single-fine">Add Single Fine</TabsTrigger>
          <TabsTrigger value="group-fine">Add Group Fine</TabsTrigger>
        </TabsList>
        <TabsContent value="single-fine">
          <Suspense>
            <FineForm playersListData={players} finesListData={fines} activeTeamId={activeTeamId} seasons={seasons} />
          </Suspense>
        </TabsContent>
        <TabsContent value="group-fine">
          <Suspense>
            <MultipleFineForm  playersListData={players} finesListData={fines} activeTeamId={activeTeamId} seasons={seasons} />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
