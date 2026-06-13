import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { UserRepository } from './repository.js';
import {
  User,
  Invitation,
  InviteUserInput,
  UpdateUserInput,
  ListUsersFilters,
  AcceptInvitationInput,
} from './types.js';
import { PaginationParams, PaginatedResult } from '../../shared/types/index.js';
import { buildPaginatedResult, sanitizeEmail } from '../../shared/utils/index.js';
import {
  NotFoundError,
  ConflictError,
  SeatLimitExceededError,
  InvalidInvitationTokenError,
} from '../../shared/errors/index.js';

const BCRYPT_ROUNDS = 12;
const INVITATION_TTL_HOURS = 72;
// Placeholder seat limit — real enforcement belongs in tenant/billing service
const DEFAULT_SEAT_LIMIT = 500;

export class UserService {
  constructor(private readonly userRepo: UserRepository) {}

  async listUsers(
    tenantId: string,
    filters: ListUsersFilters,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<User>> {
    const { rows, total } = await this.userRepo.findAll(tenantId, filters, pagination);
    return buildPaginatedResult(rows, total, pagination);
  }

  async getUser(id: string, tenantId: string): Promise<User> {
    const user = await this.userRepo.findById(id, tenantId);
    if (!user) throw new NotFoundError('User', id);
    return user;
  }

  async getUserByEmail(email: string, tenantId: string): Promise<User | null> {
    return this.userRepo.findByEmail(sanitizeEmail(email), tenantId);
  }

  async inviteUser(tenantId: string, data: InviteUserInput): Promise<{ invitation: Invitation }> {
    const withinLimit = await this.checkSeatLimit(tenantId);
    if (!withinLimit) throw new SeatLimitExceededError();

    const existing = await this.userRepo.findByEmail(sanitizeEmail(data.email), tenantId);
    if (existing) {
      throw new ConflictError(
        `A user with email '${data.email}' already exists in this tenant`,
        { email: data.email },
      );
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000);

    const invitation = await this.userRepo.createInvitation({
      tenantId,
      email: sanitizeEmail(data.email),
      role: data.role,
      tokenHash,
      expiresAt,
      departmentId: data.departmentId ?? null,
      branchId: data.branchId ?? null,
      createdBy: data.invitedBy ?? null,
    });

    // Return raw token for delivery (email/notification — handled by caller)
    return { invitation: { ...invitation, token: rawToken } };
  }

  async updateUser(id: string, tenantId: string, data: UpdateUserInput): Promise<User> {
    const updated = await this.userRepo.update(id, tenantId, data);
    if (!updated) throw new NotFoundError('User', id);
    return updated;
  }

  async deactivateUser(id: string, tenantId: string): Promise<User> {
    const user = await this.userRepo.findById(id, tenantId);
    if (!user) throw new NotFoundError('User', id);
    const updated = await this.userRepo.updateStatus(id, tenantId, 'inactive');
    return updated!;
  }

  async reactivateUser(id: string, tenantId: string): Promise<User> {
    const user = await this.userRepo.findById(id, tenantId);
    if (!user) throw new NotFoundError('User', id);
    const updated = await this.userRepo.updateStatus(id, tenantId, 'active');
    return updated!;
  }

  async triggerPasswordReset(id: string, tenantId: string): Promise<void> {
    const user = await this.userRepo.findById(id, tenantId);
    if (!user) throw new NotFoundError('User', id);
    // Password reset token generation / email dispatch is handled by auth/notifications service.
    // This method validates the user exists and is in the correct tenant.
  }

  async forceLogout(id: string, tenantId: string): Promise<void> {
    const user = await this.userRepo.findById(id, tenantId);
    if (!user) throw new NotFoundError('User', id);
    await this.userRepo.revokeAllSessions(id);
  }

  async acceptInvitation(input: AcceptInvitationInput): Promise<User> {
    const tokenHash = crypto.createHash('sha256').update(input.token).digest('hex');
    const invitation = await this.userRepo.findInvitationByToken(tokenHash);

    if (!invitation) throw new InvalidInvitationTokenError();
    if (invitation.acceptedAt) throw new InvalidInvitationTokenError();
    if (invitation.expiresAt < new Date()) throw new InvalidInvitationTokenError();

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const user = await this.userRepo.create({
      tenantId: invitation.tenantId,
      email: invitation.email,
      passwordHash,
      firstName: input.firstName ?? '',
      lastName: input.lastName ?? '',
      role: invitation.role,
      status: 'active',
      departmentId: invitation.departmentId,
      branchId: invitation.branchId,
    });

    await this.userRepo.markInvitationAccepted(invitation.id);

    return user;
  }

  async checkSeatLimit(tenantId: string): Promise<boolean> {
    const activeCount = await this.userRepo.countActiveByTenant(tenantId);
    return activeCount < DEFAULT_SEAT_LIMIT;
  }
}
