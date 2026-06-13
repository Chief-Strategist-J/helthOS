import type { FastifyRequest, FastifyReply } from 'fastify'
import { trace, SpanStatusCode } from '@opentelemetry/api'
import type { Container } from '../../../../shared/di'
import { AppError } from '../../../../shared/errors'

const tracer = trace.getTracer('node.auth')

// ── Login ─────────────────────────────────────────────────────────────────────

interface LoginBody {
  email: string
  password: string
  tenantCode: string
}

export function loginHandler(container: Container) {
  return async function handler(
    request: FastifyRequest<{ Body: LoginBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const span = tracer.startSpan('auth.login')
    try {
      const { email, password, tenantCode } = request.body

      span.setAttributes({
        'auth.email': email,
        'auth.tenantCode': tenantCode,
        'http.method': 'POST',
        'http.route': '/auth/login',
      })

      const result = await container.authService.login(email, password, tenantCode)

      span.setStatus({ code: SpanStatusCode.OK })
      await reply.code(200).send({ success: true, data: result })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      if (err instanceof AppError) {
        await reply.code(err.httpStatus).send({
          success: false,
          error: { code: err.code, message: err.message },
        })
        return
      }
      request.log.error(err, 'Unexpected error in loginHandler')
      await reply.code(500).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      })
    } finally {
      span.end()
    }
  }
}

// ── Logout ────────────────────────────────────────────────────────────────────

interface JwtPayload {
  sub: string
  sessionId: string
  tenantId: string
  role: string
}

export function logoutHandler(container: Container) {
  return async function handler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const span = tracer.startSpan('auth.logout')
    try {
      const payload = request.user as JwtPayload
      const sessionId = payload.sessionId

      span.setAttributes({
        'auth.userId': payload.sub,
        'auth.sessionId': sessionId,
        'http.route': '/auth/logout',
      })

      await container.authService.logout(sessionId)

      span.setStatus({ code: SpanStatusCode.OK })
      await reply.code(204).send()
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      if (err instanceof AppError) {
        await reply.code(err.httpStatus).send({
          success: false,
          error: { code: err.code, message: err.message },
        })
        return
      }
      request.log.error(err, 'Unexpected error in logoutHandler')
      await reply.code(500).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      })
    } finally {
      span.end()
    }
  }
}

// ── Refresh ───────────────────────────────────────────────────────────────────

interface RefreshBody {
  refreshToken: string
}

export function refreshHandler(container: Container) {
  return async function handler(
    request: FastifyRequest<{ Body: RefreshBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const span = tracer.startSpan('auth.refresh')
    try {
      span.setAttributes({ 'http.route': '/auth/refresh' })

      const tokenPair = await container.authService.refresh(request.body.refreshToken)

      span.setStatus({ code: SpanStatusCode.OK })
      await reply.code(200).send({ success: true, data: tokenPair })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      if (err instanceof AppError) {
        await reply.code(err.httpStatus).send({
          success: false,
          error: { code: err.code, message: err.message },
        })
        return
      }
      request.log.error(err, 'Unexpected error in refreshHandler')
      await reply.code(500).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      })
    } finally {
      span.end()
    }
  }
}

// ── Forgot password ───────────────────────────────────────────────────────────

interface ForgotPasswordBody {
  email: string
}

export function forgotPasswordHandler(container: Container) {
  return async function handler(
    request: FastifyRequest<{ Body: ForgotPasswordBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const span = tracer.startSpan('auth.forgotPassword')
    try {
      span.setAttributes({
        'auth.email': request.body.email,
        'http.route': '/auth/forgot-password',
      })

      // Always return 202 regardless of whether the email exists (prevents enumeration)
      await container.authService.forgotPassword(request.body.email)

      span.setStatus({ code: SpanStatusCode.OK })
      await reply.code(202).send({
        success: true,
        data: { message: 'If that email is registered you will receive a reset link shortly' },
      })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      // Still return 202 to prevent email enumeration — log internally
      request.log.error(err, 'Error in forgotPasswordHandler')
      await reply.code(202).send({
        success: true,
        data: { message: 'If that email is registered you will receive a reset link shortly' },
      })
    } finally {
      span.end()
    }
  }
}

// ── Reset password ────────────────────────────────────────────────────────────

interface ResetPasswordBody {
  token: string
  newPassword: string
}

export function resetPasswordHandler(container: Container) {
  return async function handler(
    request: FastifyRequest<{ Body: ResetPasswordBody }>,
    reply: FastifyReply,
  ): Promise<void> {
    const span = tracer.startSpan('auth.resetPassword')
    try {
      span.setAttributes({ 'http.route': '/auth/reset-password' })

      await container.authService.resetPassword(request.body.token, request.body.newPassword)

      span.setStatus({ code: SpanStatusCode.OK })
      await reply.code(200).send({
        success: true,
        data: { message: 'Password reset successfully' },
      })
    } catch (err) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: String(err) })
      if (err instanceof AppError) {
        await reply.code(err.httpStatus).send({
          success: false,
          error: { code: err.code, message: err.message },
        })
        return
      }
      request.log.error(err, 'Unexpected error in resetPasswordHandler')
      await reply.code(500).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      })
    } finally {
      span.end()
    }
  }
}
