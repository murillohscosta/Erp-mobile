import type { ApiErrorCode, ApiErrorResponse } from '@/types/api';

const MESSAGES: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'Dados informados sao invalidos. Revise os campos e tente novamente.',
  INVALID_CREDENTIALS: 'Email ou senha incorretos.',
  ACCOUNT_DISABLED: 'Sua conta esta desativada. Procure um administrador.',
  ACCOUNT_LOCKED: 'Conta bloqueada apos muitas tentativas. Tente novamente em alguns minutos.',
  TOKEN_EXPIRED: 'Sua sessao expirou. Faca login novamente.',
  TOKEN_INVALID: 'Sessao invalida. Faca login novamente.',
  REFRESH_TOKEN_EXPIRED: 'Sua sessao expirou. Faca login novamente.',
  INSUFFICIENT_PERMISSIONS: 'Voce nao tem permissao para esta acao.',
  RESOURCE_NOT_FOUND: 'Recurso nao encontrado.',
  RESOURCE_CONFLICT: 'Conflito de dados. Verifique e tente novamente.',
  RATE_LIMIT_EXCEEDED: 'Muitas tentativas. Aguarde um pouco antes de tentar de novo.',
  INTERNAL_ERROR: 'Algo deu errado no servidor. Tente novamente mais tarde.',
};

export function friendlyErrorMessage(error: unknown, fallback = 'Algo deu errado.'): string {
  if (isApiErrorResponse(error)) {
    const known = MESSAGES[error.code as ApiErrorCode];
    if (known) return known;
    return error.message || fallback;
  }
  if (isNetworkError(error)) {
    return 'Sem conexao com o servidor. Verifique sua internet e tente novamente.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ApiErrorResponse>;
  return (
    typeof candidate.code === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.status === 'number'
  );
}

export function isNetworkError(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { message?: unknown; code?: unknown };
  if (candidate.code === 'ERR_NETWORK' || candidate.code === 'ECONNABORTED') return true;
  return typeof candidate.message === 'string' && /network/i.test(candidate.message);
}
