export interface LoginResponse {
  token: string
}

export interface SystemStatus {
  auxiliares_last_sync: string | null
  auxiliares_total: number
  auxiliares_last_id: string | null
  monitores_last_sync: string | null
  monitores_total: number
  web_last_sync: string | null
  web_total: number
}

export type SyncSource = 'monitores' | 'auxiliares' | 'web'

export interface SyncResponse {
  status: 'started'
  source: string
}

export interface SecretRequest {
  name: string
  value: string
}

export interface SecretResponse {
  ok: true
}

export interface JwtPayload {
  sub: string
  exp: number
}
