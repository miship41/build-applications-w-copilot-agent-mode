import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw httpError('Activity request body must be an object', 400);
  }

  const { userId, teamId, type, minutes } = input;

  if (!isValidObjectId(userId)) {
    throw httpError('A valid userId is required', 400);
  }

  if (!isValidObjectId(teamId)) {
    throw httpError('A valid teamId is required', 400);
  }

  if (typeof type !== 'string' || type.trim().length === 0) {
    throw httpError('Activity type is required', 400);
  }

  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) {
    throw httpError('Minutes must be a non-negative number', 400);
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);

  if (!user) {
    throw httpError('User not found', 404);
  }

  if (!team) {
    throw httpError('Team not found', 404);
  }

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });

  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw httpError('Team request body must be an object', 400);
  }

  const name = input.name;
  const mascot = input.mascot;
  const members = input.members ?? [];

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw httpError('Team name is required', 400);
  }

  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw httpError('Team mascot is required', 400);
  }

  if (!Array.isArray(members)) {
    throw httpError('Team members must be an array', 400);
  }

  if (!members.every(isValidObjectId)) {
    throw httpError('Every team member must have a valid user ID', 400);
  }

  const uniqueMemberIds = [...new Set(members)];

  if (uniqueMemberIds.length > 0) {
    const existingUsers = await User.find({
      _id: { $in: uniqueMemberIds },
    })
      .select('_id')
      .lean();

    if (existingUsers.length !== uniqueMemberIds.length) {
      throw httpError('One or more team members were not found', 404);
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: uniqueMemberIds,
  });

  if (uniqueMemberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: uniqueMemberIds } },
      { $set: { team: team._id } },
    );
  }

  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1, _id: 1 } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
  ]);

  return totals.map((entry, index) => ({
    teamName: entry.team.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const email = userEmail.trim();

  if (!email) {
    throw httpError('A user email is required', 400);
  }

  const user = await User.findOne({ email }).lean();

  if (!user) {
    throw httpError('User not found', 404);
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  let focus: string;

  if (recentActivity) {
    const activityType = recentActivity.type.toLowerCase();

    if (['run', 'walk', 'cycle', 'cardio'].includes(activityType)) {
      focus = 'endurance';
    } else if (activityType === 'strength') {
      focus = 'strength';
    } else {
      focus = user.fitnessGoal;
    }
  } else {
    focus = user.fitnessGoal;
  }

  let workout = await Workout.findOne({ focus }).lean();

  if (!workout) {
    workout = await Workout.findOne().lean();
  }

  if (!workout) {
    return [];
  }

  let reason: string;

  if (recentActivity) {
    reason = `Recent ${recentActivity.type} activity suggests this ${focus} workout`;
  } else {
    reason = `Your fitness goal is ${focus}, so this workout matches your activity goal`;
  }

  return [
    {
      ...workout,
      reason,
    },
  ];
}