import { useApiData } from '../api/useApiData.js';

type Suggestion = { _id?: string; title: string; reason: string };

export default function Workouts() {
  const state = useApiData<{ suggestions: Suggestion[] }>(
    `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
  );

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommended workouts for mona@example.com based on activity patterns.</p>
        {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
        {state.status === 'error' && <p role="alert">Unable to load workout suggestions.</p>}
        {state.status === 'success' && (
          state.data.suggestions.length === 0
            ? <p>No workout suggestions yet.</p>
            : <ul>
              {state.data.suggestions.map((suggestion, index) => (
                <li key={suggestion._id ?? index}>{suggestion.title}: {suggestion.reason}</li>
              ))}
            </ul>
        )}
      </div>
    </section>
  );
}
