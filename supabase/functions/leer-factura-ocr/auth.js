export function extraerTokenBearer(authorization = '') {
  if (typeof authorization !== 'string') return null
  const match = authorization.trim().match(/^Bearer\s+(\S+)\s*$/i)
  return match?.[1] || null
}
