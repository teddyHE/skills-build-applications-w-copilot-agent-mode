import { useApiData } from '../api/useApiData.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const state = useApiData<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {state.status === 'loading' && <p role="status">Loading leaderboard...</p>}
        {state.status === 'error' && <p role="alert">Unable to load leaderboard.</p>}
        {state.status === 'success' && (
          state.data.leaderboard.length === 0
            ? <p>No leaderboard scores yet.</p>
            : <ol>
              {state.data.leaderboard.map((entry, index) => (
                <li key={index} value={entry.rank}>{entry.teamName}: {entry.totalPoints} points</li>
              ))}
            </ol>
        )}
      </div>
    </section>
  );
}
