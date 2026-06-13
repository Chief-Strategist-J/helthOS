// ── Generic API envelope types ────────────────────────────────────────────────

/**
 * Standard success response envelope used by all REST handlers.
 */
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/**
 * Standard error response envelope used by all REST handlers.
 */
export interface ApiError {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}
