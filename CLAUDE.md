# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ERP Omnichannel — app mobile (React Native + Expo) para a Etapa 1 (Base Estrutural e Segurança / RBAC + JWT).
A fonte da verdade dos contratos esta em `../docs/contratos.md` (versao 1.0.0).

## Stack

- React Native 0.81 + Expo SDK 54 (managed workflow)
- TypeScript strict mode (sem `any`)
- React Navigation v7 (Native Stack): `AuthStack` (Login) e `AppStack` (telas autenticadas)
- Zustand para estado global de autenticacao (`useAuthStore`)
- Axios com interceptors para Bearer token + refresh em 401
- expo-secure-store para tokens e perfil do usuario (NUNCA AsyncStorage para dados sensiveis)
- react-hook-form + zod para formularios e validacao

## Comandos

| Comando | Descricao |
|---|---|
| `npm install` | Instala dependencias |
| `npx expo start` | Sobe o Metro Bundler (escolhe Android/iOS/Web no menu) |
| `npx expo run:android` | Build nativo Android (precisa de Android Studio + emulador ou device) |
| `npx expo run:ios` | Build nativo iOS (somente em macOS com Xcode) |
| `npm run android` | Atalho para `expo start --android` (Expo Go) |
| `npm run ios` | Atalho para `expo start --ios` (Expo Go, somente macOS) |
| `npm run web` | Sobe a versao web do Expo (debug rapido) |
| `npm run typecheck` | TypeScript em modo `--noEmit` |

## Variaveis de ambiente

`EXPO_PUBLIC_API_BASE_URL` — URL base da API.

- Emulador Android: `http://10.0.2.2:8080/api/v1`
- Simulador iOS:    `http://localhost:8080/api/v1`
- Dispositivo fisico: `http://<IP-DA-MAQUINA>:8080/api/v1`

Copie `.env.example` para `.env` antes de rodar o app.

## Convencoes

- **Path alias:** `@/*` aponta para `src/*` (configurado em `tsconfig.json`).
- **Armazenamento seguro:** access e refresh tokens **EXCLUSIVAMENTE** em `expo-secure-store`. Chaves: `erp.accessToken`, `erp.refreshToken`, `erp.userProfile` (centralizadas em `src/utils/secureStorage.ts`).
- **Access token em memoria:** alem do secure store, o access token vive no `useAuthStore` (Zustand) e e injetado pelo interceptor axios a cada requisicao.
- **Auto-login:** `useAuthBootstrap` (chamado em `App.tsx`) le o secure store na inicializacao, valida com `/auth/me`, tenta `/auth/refresh` se necessario, e cai em Login se ambos falharem.
- **Erros da API:** sempre traduzir o campo `code` retornado (formato RFC 7807 simplificado, secao 1.3 dos contratos) usando `src/utils/errorMessages.ts`. Nunca exibir `message` cru.
- **Erros de rede:** `friendlyErrorMessage` detecta falhas de conexao e exibe mensagem clara com botao de retry nas telas.
- **RBAC:** verificacoes baseadas em `roles` do usuario autenticado (`useAuthStore`). Permissions efetivas sao resolvidas server-side.
- **Sem mocks:** integracao real com a API a partir da task #11.
- **Commits:** mensagens em portugues descritivas.

## Estrutura

```
src/
  api/
    authService.ts   Endpoints de /auth/*
    client.ts        Axios + interceptors (Bearer, refresh em 401, logout em falha)
  components/        Componentes reutilizaveis
  config/env.ts      Acesso a EXPO_PUBLIC_*
  hooks/
    useAuthBootstrap.ts   Auto-login na inicializacao
  navigation/
    AppStack.tsx     Stack autenticada (Home, ...)
    AuthStack.tsx    Stack publica (Login)
    RootNavigator.tsx     Decide AuthStack vs AppStack pelo status do useAuthStore
    types.ts         ParamList tipadas
  screens/
    app/             Telas autenticadas
    auth/            Telas publicas (Login)
  stores/
    authStore.ts     Zustand: status, accessToken, user
  types/api.ts       Tipos dos contratos da API
  utils/
    errorMessages.ts Traducao de codigos de erro
    secureStorage.ts Wrapper tipado em torno de expo-secure-store
App.tsx              Entry: SafeAreaProvider + RootNavigator + bootstrap
index.ts             registerRootComponent
```
