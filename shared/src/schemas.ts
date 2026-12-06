import { z } from 'zod';
import { MAX_STAKE, MIN_STAKE, ROOM_MILESTONES } from './types.js';
import { containsProfanity } from './profanity.js';

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, 'Display name must be at least 2 characters')
  .max(16, 'Display name must be at most 16 characters')
  .regex(
    /^[a-zA-Z0-9 _-]+$/,
    'Display name may only contain letters, numbers, spaces, underscores, and hyphens'
  )
  .refine((val) => !containsProfanity(val), {
    message: 'Please choose an appropriate display name',
  });

export const roomCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Room code must be a 4-digit number');

export const matchIdSchema = z
  .string()
  .trim()
  .min(1, 'Match ID is required')
  .max(80, 'Match ID is too long');

const MILESTONE_IDS = ROOM_MILESTONES.map((m) => m.id) as [string, ...string[]];

export const roomMilestoneSchema = z.enum(MILESTONE_IDS, {
  errorMap: () => ({ message: 'Please select a milestone before creating a room' }),
});

export const createRoomSchema = z.object({
  matchId: matchIdSchema,
  hostName: displayNameSchema,
  milestone: roomMilestoneSchema.optional(),
});

export const joinRoomSchema = z.object({
  displayName: displayNameSchema,
});

export const submitPredictionSchema = z.union([
  z.object({
    questionId: z.string().min(1, 'Question ID is required'),
    pass: z.literal(true),
  }),
  z.object({
    questionId: z.string().min(1, 'Question ID is required'),
    pass: z.literal(false).optional(),
    choice: z.string().trim().min(1, 'Please select a prediction option'),
    stake: z
      .number()
      .int('Points must be a whole number')
      .min(MIN_STAKE, `Minimum prediction is ${MIN_STAKE} points`)
      .max(MAX_STAKE, `Maximum prediction is ${MAX_STAKE} points`),
  }),
]);

export const joinRoomChannelSchema = z.object({
  code: roomCodeSchema,
  token: z.string().min(1, 'Session token is required'),
});

export const heartbeatSchema = z.object({
  code: roomCodeSchema.optional(),
  timestamp: z.number().optional(),
});

export const umpiChatSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Please ask Your Umpi a question')
    .max(400, 'Question must be 400 characters or less'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      })
    )
    .max(8)
    .optional(),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type SubmitPredictionInput = z.infer<typeof submitPredictionSchema>;
export type JoinRoomChannelInput = z.infer<typeof joinRoomChannelSchema>;
export type UmpiChatInput = z.infer<typeof umpiChatSchema>;
