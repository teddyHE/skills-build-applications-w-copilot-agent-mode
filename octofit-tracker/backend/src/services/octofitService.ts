import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function apiError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw apiError('Valid activity data is required', 400);
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw apiError('Valid activity data is required', 400);
  }

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw apiError('Invalid user or team ID', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);

  if (!user || !team) {
    throw apiError('User or team does not exist', 404);
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw apiError('Valid team data is required', 400);
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw apiError('A team name is required', 400);
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw apiError('A team mascot is required', 400);
  }
  if (members !== undefined && !Array.isArray(members)) {
    throw apiError('Team members must be an array', 400);
  }

  const memberIds = members === undefined ? [] : members;
  if (
    memberIds.some(
      (memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId),
    )
  ) {
    throw apiError('Invalid team member ID', 400);
  }

  if (memberIds.length > 0) {
    const existingMembers = await User.find({
      _id: { $in: memberIds },
    }).select('_id').lean();

    if (existingMembers.length !== new Set(memberIds).size) {
      throw apiError('One or more team members do not exist', 404);
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1 } },
  ]);

  if (totals.length === 0) {
    return [];
  }

  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).select('_id name').lean();
  const teamNames = new Map(
    teams.map((team) => [team._id.toString(), team.name]),
  );

  return totals
    .filter((entry) => teamNames.has(entry._id.toString()))
    .map((entry, index) => ({
      teamName: teamNames.get(entry._id.toString()),
      totalPoints: entry.totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw apiError('A user email is required', 400);
  }

  const user = await User.findOne({
    email: userEmail.trim().toLowerCase(),
  }).lean();
  if (!user) {
    throw apiError('User not found', 404);
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .select('type')
    .lean();

  const recentType = typeof recentActivity?.type === 'string'
    ? recentActivity.type.trim().toLowerCase()
    : '';
  const goal = typeof user.fitnessGoal === 'string'
    ? user.fitnessGoal.trim().toLowerCase()
    : '';

  const activityFocus = recentType === 'strength'
    ? 'strength'
    : recentType === 'run' || recentType === 'cycle'
      ? 'endurance'
      : '';
  const focus = activityFocus || goal;

  const workouts = await Workout.find().lean();
  const matching = focus
    ? workouts.filter((workout) =>
      typeof workout.focus === 'string'
      && workout.focus.toLowerCase() === focus)
    : [];
  const ordered = [
    ...matching,
    ...workouts.filter((workout) => !matching.includes(workout)),
  ];

  return ordered.map((workout) => ({
    ...workout,
    reason: recentType
      ? `Recommended for your recent ${recentType} activity and ${focus} goal.`
      : `Recommended to support your ${focus} fitness goal.`,
  }));
}

export { User };
