import { apiCall, type ApiResult } from './client'
import type { LoginResponse, SystemStatus, SyncSource, SyncResponse, SecretRequest, SecretResponse } from '../types/admin'

export async function login(password: string): Promise<ApiResult<LoginResponse>> {
  return apiCall<LoginResponse>({
    method: 'POST',
    path: '/admin/login',
    body: { password },
  })
}

export async function getStatus(token: string): Promise<ApiResult<SystemStatus>> {
  return apiCall<SystemStatus>({
    method: 'GET',
    path: '/admin/status',
    token,
  })
}

export async function triggerSync(source: SyncSource, token: string): Promise<ApiResult<SyncResponse>> {
  return apiCall<SyncResponse>({
    method: 'POST',
    path: '/admin/sync',
    body: { source },
    token,
  })
}

export async function updateSecret(secret: SecretRequest, token: string): Promise<ApiResult<SecretResponse>> {
  return apiCall<SecretResponse>({
    method: 'POST',
    path: '/admin/secrets',
    body: secret,
    token,
  })
}
