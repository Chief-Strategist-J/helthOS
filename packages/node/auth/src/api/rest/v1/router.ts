import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import fp from 'fastify-plugin'
import { z } from 'zod'
import type { Container } from '../../../shared/di'
import {
  loginHandler,
  logoutHandler,
  refreshHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
} from './handlers/auth.handler'

// ── Request schemas (Zod) ─────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email({ message: 'Valid email required' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  tenantCode: z.string().min(1, { message: 'tenantCode is required' }),
})

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, { message: 'refreshToken is required' }),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email({ message: 'Valid email required' }),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1, { message: 'token is required' }),
  newPassword: z.string().min(8, { message: 'newPassword must be at least 8 characters' }),
})

// ── Plugin options ────────────────────────────────────────────────────────────

interface AuthRouterOptions extends FastifyPluginOptions {
  container: Container
}

// ── Router plugin ─────────────────────────────────────────────────────────────

async function authRouterPlugin(
  app: FastifyInstance,
  opts: AuthRouterOptions,
): Promise<void> {
  const { container } = opts

  // Decorate the request so handlers can access the DI container
  app.decorate('container', container)

  // POST /auth/login — tighter rate limit to deter brute-force
  app.post(
    '/login',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      preHandler: async (request, reply) => {
        const result = loginSchema.safeParse(request.body)
        if (!result.success) {
          return reply.code(400).send({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              details: result.error.flatten(),
            },
          })
        }
        request.body = result.data
      },
    },
    loginHandler(container),
  )

  // POST /auth/logout — requires valid Bearer token
  app.post(
    '/logout',
    {
      preHandler: async (request, reply) => {
        try {
          await request.jwtVerify()
        } catch {
          return reply.code(401).send({
            success: false,
            error: { code: 'TOKEN_INVALID', message: 'Missing or invalid access token' },
          })
        }
      },
    },
    logoutHandler(container),
  )

  // POST /auth/refresh
  app.post(
    '/refresh',
    {
      preHandler: async (request, reply) => {
        const result = refreshSchema.safeParse(request.body)
        if (!result.success) {
          return reply.code(400).send({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              details: result.error.flatten(),
            },
          })
        }
        request.body = result.data
      },
    },
    refreshHandler(container),
  )

  // POST /auth/forgot-password
  app.post(
    '/forgot-password',
    {
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      preHandler: async (request, reply) => {
        const result = forgotPasswordSchema.safeParse(request.body)
        if (!result.success) {
          return reply.code(400).send({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              details: result.error.flatten(),
            },
          })
        }
        request.body = result.data
      },
    },
    forgotPasswordHandler(container),
  )

  // POST /auth/reset-password
  app.post(
    '/reset-password',
    {
      preHandler: async (request, reply) => {
        const result = resetPasswordSchema.safeParse(request.body)
        if (!result.success) {
          return reply.code(400).send({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              details: result.error.flatten(),
            },
          })
        }
        request.body = result.data
      },
    },
    resetPasswordHandler(container),
  )
}

export const authRouter = fp(authRouterPlugin, {
  name: 'auth-router',
  fastify: '4.x',
})
