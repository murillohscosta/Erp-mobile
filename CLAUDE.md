# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ERP Omnichannel — app mobile (React Native + Expo). Etapas 1 (Auth/RBAC/JWT) e 2 (Inventario) implementadas.
Fontes normativas: `../docs/contratos.md` (Etapa 1) e `../docs/contratos-etapa2.md` (Etapa 2).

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
- **RBAC:** `useAuthStore.hasPermission(permission)` verifica localmente via mapa ROLE_PERMISSIONS. Autorizacao definitiva e server-side via `@PreAuthorize`.
- **Formularios de inventario:** implementados como modais bottom-sheet (`Modal` do react-native) dentro da propria tela de lista, sem navegacao extra.
- **Paginacao:** FlatList com `onEndReached` + `onEndReachedThreshold` para carregamento progressivo. Primeira pagina sempre reset; paginas seguintes append.
- **Sem mocks:** integracao real com a API em todas as telas.
- **Commits:** mensagens em portugues descritivas.

## Tarefas (Etapa 4 — Relatórios Mobile)

- [x] Tipos de relatório adicionados em `src/types/api.ts` (DashboardDto, InventoryReportDto)
- [x] `src/api/reportService.ts` — getDashboard, getInventoryReport
- [x] `src/navigation/types.ts` — Reports adicionado ao AppStackParamList
- [x] `src/navigation/AppStack.tsx` — ReportsScreen registrado
- [x] `src/screens/app/ReportsScreen.tsx` — dashboard com métricas, pedidos por status, top produtos, estoque baixo
- [x] `src/screens/app/HomeScreen.tsx` — card "Relatórios" adicionado

## Tarefas (Etapa 3 — Vendas/Pedidos Mobile)

- [x] Tipos de pedido adicionados em `src/types/api.ts` (Order, OrderSummary, OrderItem, OrderStatus, CustomerSummary)
- [x] Permissoes ORDER_* em `src/stores/authStore.ts` ROLE_PERMISSIONS
- [x] Erros ORDER_NOT_EDITABLE + INVALID_TRANSITION em `src/utils/errorMessages.ts`
- [x] `src/api/orderService.ts` — CRUD + itens + confirm/invoice/cancel
- [x] `src/navigation/types.ts` — Orders e OrderDetail adicionados
- [x] `src/navigation/AppStack.tsx` — OrdersScreen e OrderDetailScreen registrados
- [x] `src/screens/app/OrdersScreen.tsx` — lista paginada com filtro de status + modal criar pedido
- [x] `src/screens/app/OrderDetailScreen.tsx` — detalhes + itens + acoes de status
- [x] `src/screens/app/HomeScreen.tsx` — card "Pedidos" adicionado

## Tarefas (Etapa 2 — Inventario Mobile)

- [x] Tipos de inventario adicionados em `src/types/api.ts` (Category, Supplier, Customer, Product, StockMovement, PageResponse)
- [x] `useAuthStore.hasPermission()` implementado com mapa ROLE_PERMISSIONS
- [x] `src/api/inventoryService.ts` — CRUD de categorias, fornecedores, clientes, produtos e movimentacoes
- [x] `src/utils/errorMessages.ts` — INSUFFICIENT_STOCK + DOCUMENT_INVALID adicionados
- [x] Navegacao atualizada: Home → Products | Customers | Categories | Suppliers | StockMovements
- [x] `HomeScreen` — dashboard com metricas (produtos ativos, estoque baixo, clientes) + cards de navegacao
- [x] `ProductsScreen` — lista paginada, filtro de estoque baixo, modais de CRUD e movimentacao
- [x] `CustomersScreen` — lista paginada, busca, modal CRUD com CPF/CNPJ
- [x] `CategoriesScreen` — lista, modal CRUD simples
- [x] `SuppliersScreen` — lista paginada, busca, modal CRUD
- [x] `StockMovementsScreen` — historico paginado com filtro por tipo

## Estrutura

```
src/
  api/
    authService.ts       Endpoints de /auth/*
    client.ts            Axios + interceptors (Bearer, refresh em 401, logout em falha)
    inventoryService.ts  CRUD de categorias, fornecedores, clientes, produtos, movimentacoes
    orderService.ts      CRUD de pedidos + itens + confirm/invoice/cancel
  config/env.ts          Acesso a EXPO_PUBLIC_*
  hooks/
    useAuthBootstrap.ts  Auto-login na inicializacao
  navigation/
    AppStack.tsx         Stack autenticada (Home + inventario + pedidos)
    AuthStack.tsx        Stack publica (Login)
    RootNavigator.tsx    Decide AuthStack vs AppStack
    types.ts             ParamList tipadas
  screens/
    app/
      HomeScreen.tsx         Dashboard + metricas + cards de navegacao
      ProductsScreen.tsx     Lista de produtos + CRUD + movimentacao de estoque
      CustomersScreen.tsx    Lista de clientes + CRUD
      CategoriesScreen.tsx   Lista de categorias + CRUD
      SuppliersScreen.tsx    Lista de fornecedores + CRUD
      StockMovementsScreen.tsx  Historico de movimentacoes com filtro
      OrdersScreen.tsx       Lista de pedidos com filtro de status + criar pedido
      OrderDetailScreen.tsx  Detalhes + itens + acoes de status
    auth/
      LoginScreen.tsx    Tela de login
  stores/
    authStore.ts         Zustand: status, accessToken, user, hasPermission()
  types/api.ts           Todos os tipos (auth + inventario + pedidos)
  utils/
    errorMessages.ts     Traducao de codigos de erro (inclui INSUFFICIENT_STOCK, DOCUMENT_INVALID, ORDER_NOT_EDITABLE, INVALID_TRANSITION)
    secureStorage.ts     Wrapper tipado em torno de expo-secure-store
App.tsx                  Entry: SafeAreaProvider + RootNavigator + bootstrap
index.ts                 registerRootComponent
```
