"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { StandardLayout } from "@/components/ui/Layout";
import { LeaderboardView } from "@/components/LeaderboardView";
import { HallOfFameView } from "@/components/HallOfFame";
import { PayoutsView } from "@/components/PayoutsView";
import { BanterFeed } from "@/components/BanterFeed";

function HomeContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [currentTab, setCurrentTab] = useState(tabParam || "leaderboard");

  useEffect(() => {
    if (tabParam && ["leaderboard", "payouts", "banter", "halloffame"].includes(tabParam)) {
      setCurrentTab(tabParam);
    }
  }, [tabParam]);

  return (
    <StandardLayout currentTab={currentTab} setCurrentTab={setCurrentTab}>
      {currentTab === "leaderboard" && <LeaderboardView />}
      {currentTab === "payouts" && <PayoutsView />}
      {currentTab === "banter" && <BanterFeed />}
      {currentTab === "halloffame" && <HallOfFameView />}
    </StandardLayout>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center animate-pulse">Loading Swingstakes...</div>}>
      <HomeContent />
    </Suspense>
  );
}
