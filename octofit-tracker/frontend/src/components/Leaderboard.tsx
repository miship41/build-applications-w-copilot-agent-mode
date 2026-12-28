import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  return (
    <CapabilityCard<LeaderboardEntry>
      title="Leaderboard"
      description="Compare team point totals."
      path="/api/leaderboard"
      dataKey="leaderboard"
      emptyText="No leaderboard rankings available."
      renderItem={(entry) => (
        <span>
          <strong>{entry.teamName}</strong> - {entry.totalPoints} points
          {entry.rank ? ` (rank ${entry.rank})` : ''}
        </span>
      )}
    />
  );
}