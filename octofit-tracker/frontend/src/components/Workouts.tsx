import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = {
  title: string;
  reason?: string;
  focus?: string;
};

export default function Workouts() {
  return (
    <CapabilityCard<WorkoutSuggestion>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      path="/api/workouts/suggestions/mona@example.com"
      dataKey="suggestions"
      emptyText="No workout suggestions available."
      renderItem={(workout) => (
        <span>
          <strong>{workout.title}</strong>
          {workout.reason ? ` - ${workout.reason}` : ''}
        </span>
      )}
    />
  );
}