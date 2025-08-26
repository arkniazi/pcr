export function validateGitHubToken(token: string): boolean {
  // Basic GitHub token validation
  if (!token || typeof token !== 'string') {
    return false
  }

  // Remove whitespace
  token = token.trim()

  // Check if it looks like a GitHub token
  const tokenPatterns = [
    /^ghp_[a-zA-Z0-9]{36}$/, // Personal access token (classic)
    /^gho_[a-zA-Z0-9]{36}$/, // OAuth token
    /^ghu_[a-zA-Z0-9]{36}$/, // User token
    /^ghs_[a-zA-Z0-9]{36}$/, // Server token
    /^ghr_[a-zA-Z0-9]{36}$/, // Refresh token
  ]

  return tokenPatterns.some(pattern => pattern.test(token))
}

export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') {
    return ''
  }
  
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential XSS characters
    .substring(0, 1000) // Limit length
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

export function validateEnvironmentVariables() {
  const required = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'OPENAI_API_KEY',
  ]

  const missing = required.filter(key => !process.env[key])
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}