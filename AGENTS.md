# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, etc.) when working with code in this repository.

## プロジェクト概要

OOMAKAは、スケジュール共有アプリケーションです。Next.js App Router、tRPC、Prisma、NextAuth.jsを使用したフルスタックアプリケーションです。

パッケージマネージャーは pnpm 12（`package.json` の `packageManager` で固定）を使用します。インストール時にビルドスクリプトを実行してよい依存は `pnpm-workspace.yaml` の `allowBuilds` で管理しています。

## 開発コマンド

### 基本操作

```bash
# 開発サーバー起動（Turbopack使用）
pnpm run dev

# ビルド
pnpm build

# 本番サーバー起動
pnpm start

# 型チェック
pnpm typecheck
```

### データベース操作

```bash
# マイグレーション実行（本番環境）
pnpm db:migrate

# 開発環境でマイグレーション生成・実行
pnpm db:generate

# Prisma Clientの生成（スキーマ変更後に手動で実行。pnpm install時はpostinstallで自動実行）
pnpm prisma generate

# データベーススキーマを直接プッシュ
pnpm db:push

# Prisma Studioでデータベース確認
pnpm db:studio
```

### コード品質管理

```bash
# Biomeでコードチェック
pnpm check

# 自動修正（安全な修正のみ）
pnpm check:write

# 自動修正（unsafe含む）
pnpm check:unsafe
```

## アーキテクチャ

### tRPCルーター構成

tRPCルーターは`src/server/api/root.ts`で定義され、以下の2つのルーターで構成:

- **scheduleRouter** (`src/server/api/routers/schedule.ts`): スケジュール操作（CRUD）
- **urlRouter** (`src/server/api/routers/url.ts`): URL管理

### 認証システム

NextAuth.js v5（beta）を使用:

- **設定**: `src/server/auth/config.ts`
- **プロバイダー**: Discord、Apple、Google
- **アダプター**: Prisma Adapter
- **カスタムサインインページ**: `/auth`

### データベース

- **ORM**: Prisma 7
- **プロバイダー**: PostgreSQL（`@prisma/adapter-pg` ドライバーアダプター経由で接続）
- **スキーマ**: `prisma/schema.prisma`
- **CLI設定**: `prisma.config.ts`（接続URL・マイグレーションのパスを定義。`.env` は dotenv で読み込み）
- **クライアント**: `src/server/db.ts`

Prisma Clientは`prisma-client`ジェネレーターで`src/generated/prisma`に生成されます（gitignore対象）。型やクライアントは`@prisma/client`ではなく生成先からimportしてください:

```typescript
import type { Schedule } from "~/generated/prisma/client";
```

`prisma migrate dev` / `prisma db push` ではClientが自動生成されないため、スキーマ変更後は`pnpm prisma generate`を実行してください。

主要モデル:
- `User`, `Account`, `Session`: NextAuth.js認証用
- `Url`: スケジュール共有URL（パスワード保護対応）
- `Schedule`: スケジュールアイテム（日付、絵文字、テキスト）

### tRPCプロシージャタイプ

- **publicProcedure**: 認証不要のエンドポイント
- **protectedProcedure**: 認証必須のエンドポイント（`ctx.session.user`が保証される）

両方とも開発環境で人工的な遅延（100-500ms）を追加する`timingMiddleware`を使用しています。

### パスエイリアス

`tsconfig.json`で`~/`を`./src/`にマッピング:

```typescript
import { db } from "~/server/db";
```

## 環境変数

必須の環境変数は`src/env.js`で定義されています:

- `AUTH_SECRET`: NextAuth.jsシークレット（本番環境のみ必須）
- `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET`: Discord認証
- `AUTH_APPLE_ID`, `AUTH_APPLE_PRIVATE_KEY`, `AUTH_APPLE_KEY_ID`, `AUTH_APPLE_TEAM_ID`: Apple認証（オプション）。`.p8`秘密鍵からClient Secret(JWT)を`src/server/auth/apple.ts`で自動生成する
- `AUTH_APPLE_SECRET`: 上記の秘密鍵が未設定の場合のみ使う固定Client Secret（最長6か月で失効）
- `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`: Google認証（オプション）
- `DATABASE_URL`: PostgreSQL接続URL

`.env.example`を参照して`.env`ファイルを作成してください。

## 重要な実装パターン

### スケジュール期間検索

`scheduleRouter.fetchInPeriod`は日付範囲でスケジュールを取得します:

```typescript
fetchInPeriod: publicProcedure
  .input(z.object({
    urlId: z.string(),
    startDate: z.date(),
    endDate: z.date(),
  }))
  .query(async ({ ctx, input }) => {
    return ctx.db.schedule.findMany({
      where: {
        urlId: input.urlId,
        date: { gte: input.startDate, lte: input.endDate },
      },
      orderBy: [{ day: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
  })
```

### 暗号化ユーティリティ

`src/utils/encryption.ts`にパスワード保護用の暗号化機能があります。

### 共有URL構造

- URLモデルは複数のスケジュールを持つ
- オプションでパスワード保護可能
- userIdはオプション（匿名共有対応）

## プロジェクト初期化について

このプロジェクトはCreate T3 App (v7.39.3)で初期化されており、以下のスタックを使用:

- Next.js 15
- TypeScript（strictモード）
- tRPC
- Prisma 7
- NextAuth.js
- Tailwind CSS
- Biome（Linter/Formatter）
