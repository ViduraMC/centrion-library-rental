import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ERROR_CODES, HTTP_STATUS, type Role } from '../constants/index.js';
import { User, type UserRecord } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import type { LoginInput, RegisterInput } from '../validation/auth.schemas.js';

const JWT_ALGORITHM = 'HS256';
const SECONDS_PER_HOUR = 3_600;

export const SESSION_SECONDS = env.JWT_EXPIRES_IN_HOURS * SECONDS_PER_HOUR;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

// Compared against when the email is unknown, so both login failures take the same time.
const unknownUserHash = bcrypt.hash('unknown-user', env.BCRYPT_ROUNDS);

const toPublicUser = (user: Omit<UserRecord, 'passwordHash'>): PublicUser => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, env.BCRYPT_ROUNDS);

export const registerUser = async (input: RegisterInput): Promise<PublicUser> => {
  const { name, email, password } = input;
  if (await User.exists({ email })) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.EMAIL_TAKEN,
      'An account with this email already exists',
    );
  }
  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  return toPublicUser(user);
};

export const logInUser = async ({ email, password }: LoginInput): Promise<PublicUser> => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const isMatch = await bcrypt.compare(password, user?.passwordHash ?? (await unknownUserHash));
  if (!user || !isMatch) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.INVALID_CREDENTIALS,
      'Incorrect email or password',
    );
  }
  return toPublicUser(user);
};

export const createToken = (userId: string): string =>
  jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: SESSION_SECONDS,
    algorithm: JWT_ALGORITHM,
  });

/** Returns the signed-in user, or null when the token is invalid, expired or orphaned. */
export const findUserByToken = async (token: string): Promise<PublicUser | null> => {
  let userId: string | undefined;
  try {
    userId = jwt.verify(token, env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] }).sub?.toString();
  } catch {
    return null;
  }
  const user = await User.findById(userId);
  return user && toPublicUser(user);
};
