import jwt from 'jsonwebtoken';
import { GraphQLContext } from '../../context';
import crypto from 'crypto';

interface LoginArgs {
  email: string;
  password: string;
}

interface SignupArgs {
  input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    companyName: string;
  };
}

interface RefreshTokenArgs {
  refreshToken: string;
}

interface GenerateApiTokenArgs {
  name: string;
}

interface RevokeApiTokenArgs {
  id: string;
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret';

function generateTokens(userId: string, tenantId: string, email: string, role: string) {
  const accessToken = jwt.sign(
    { userId, tenantId, email, role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const refreshToken = jwt.sign(
    { userId, tenantId },
    JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: 3600,
  };
}

export const authResolvers = {
  Mutation: {
    async login(_: unknown, args: LoginArgs, context: GraphQLContext) {
      const { email, password } = args;

      const user = await context.prisma.user.findUnique({
        where: { email },
        include: { tenant: true },
      });

      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Note: In production, use bcrypt for password hashing
      const passwordValid = user.password === password;
      if (!passwordValid) {
        throw new Error('Invalid email or password');
      }

      if (!user.isActive) {
        throw new Error('User account is inactive');
      }

      // Update last login
      await context.prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      });

      return generateTokens(user.id, user.tenantId, user.email, user.role);
    },

    async signup(_: unknown, args: SignupArgs, context: GraphQLContext) {
      const { email, password, firstName, lastName, companyName } = args.input;

      // Check if user already exists
      const existingUser = await context.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Create new tenant for the company
      const tenant = await context.prisma.tenant.create({
        data: {
          name: companyName,
        },
      });

      // Create new user as admin of the tenant
      const user = await context.prisma.user.create({
        data: {
          email,
          password, // Note: hash this in production with bcrypt
          firstName,
          lastName,
          role: 'ADMIN',
          tenantId: tenant.id,
          isActive: true,
        },
      });

      return generateTokens(user.id, user.tenantId, user.email, user.role);
    },

    async refreshToken(_: unknown, args: RefreshTokenArgs) {
      try {
        const payload = jwt.verify(args.refreshToken, JWT_REFRESH_SECRET) as {
          userId: string;
          tenantId: string;
        };

        // Optionally verify user still exists
        const user = await context.prisma.user.findUnique({
          where: { id: payload.userId },
        });

        if (!user || !user.isActive) {
          throw new Error('User not found or inactive');
        }

        return generateTokens(
          user.id,
          user.tenantId,
          user.email,
          user.role
        );
      } catch (error) {
        throw new Error('Invalid refresh token');
      }
    },

    async generateApiToken(
      _: unknown,
      args: GenerateApiTokenArgs,
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const key = crypto.randomBytes(32).toString('hex');

      const apiKey = await context.prisma.apiKey.create({
        data: {
          userId: context.user.userId,
          name: args.name,
          key: key,
          tenantId: context.user.tenantId,
        },
      });

      return {
        id: apiKey.id,
        key: apiKey.key,
        name: apiKey.name,
        lastUsed: apiKey.lastUsed,
        createdAt: apiKey.createdAt,
      };
    },

    async revokeApiToken(
      _: unknown,
      args: RevokeApiTokenArgs,
      context: GraphQLContext
    ) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const apiKey = await context.prisma.apiKey.findUnique({
        where: { id: args.id },
      });

      if (!apiKey || apiKey.tenantId !== context.user.tenantId) {
        throw new Error('API key not found');
      }

      await context.prisma.apiKey.delete({
        where: { id: args.id },
      });

      return true;
    },
  },

  Query: {
    async me(_: unknown, __: unknown, context: GraphQLContext) {
      if (!context.user) {
        throw new Error('Must be authenticated');
      }

      const user = await context.prisma.user.findUnique({
        where: { id: context.user.userId },
      });

      if (!user) {
        throw new Error('User not found');
      }

      return user;
    },
  },
};
