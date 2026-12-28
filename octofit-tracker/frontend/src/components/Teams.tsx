import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  name: string;
  members?: unknown[];
};

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      path="/api/teams"
      dataKey="teams"
      emptyText="No teams yet."
      renderItem={(team) => (
        <span>
          <strong>{team.name}</strong>
          {team.members?.length ? ` - ${team.members.length} members` : ''}
        </span>
      )}
    />
  );
}