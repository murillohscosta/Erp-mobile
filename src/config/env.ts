const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error(
    'EXPO_PUBLIC_API_BASE_URL nao definida. Copie .env.example para .env e ajuste.',
  );
}

export const env = {
  apiBaseUrl,
} as const;
