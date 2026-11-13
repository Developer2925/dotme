import type { Localized } from "./types";

export type Project = {
  slug: string;
  title: string;
  /** Carousel title: thin line, heavy line. */
  lines: [string, string];
  kind: "professional" | "personal";
  year: string;
  summary: Localized;
  description: Localized;
  stack: string[];
};

export const projects: Project[] = [
  {
    slug: "sakura-ims",
    title: "Sakura IMS v2",
    lines: ["Sakura", "IMS v2"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Inventory, ordering and sales for every clinic in the group.",
      ja: "グループ全院の在庫・発注・販売を一元管理。",
    },
    description: {
      en: "Rebuild of the group's inventory system as a monorepo: admin panel, staff mobile app for phone and tablet, approver portal and a shared API. Japanese and English throughout.",
      ja: "グループの在庫システムをモノレポで再構築。管理画面、スタッフ用モバイルアプリ（スマホ・タブレット）、承認者ポータル、共通 API。全画面が日英対応。",
    },
    stack: ["TypeScript", "Fastify", "React", "Expo", "HeroUI", "Zod", "Cloud Run"],
  },
  {
    slug: "sakura-erp",
    title: "さくら会 Enterprise System",
    lines: ["さくら会", "Enterprise"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Analytics dashboard and staff portal for a dental group.",
      ja: "歯科グループ向けの経営分析ダッシュボードと職員ポータル。",
    },
    description: {
      en: "Admin analytics across the group's dental and orthodontic clinics, plus a staff portal for HR documents, applications and profiles, on a shared design system and API.",
      ja: "グループ各院（歯科・矯正）の経営分析ダッシュボードと、人事書類・申請・プロフィールを扱う職員ポータル。共通デザインシステムと API の上に構築。",
    },
    stack: ["React", "Vite", "Express", "MySQL", "Design system"],
  },
  {
    slug: "cygnex",
    title: "CYGNEX",
    lines: ["MCP control", "CYGNEX"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "A governed control plane for MCP access.",
      ja: "MCP アクセスを統制するコントロールプレーン。",
    },
    description: {
      en: "Turns connected sources such as spreadsheets into MCP servers that expose only what a policy allows — down to folders, sheets, rows and columns — with deterministic enforcement and an audit trail.",
      ja: "スプレッドシートなどのデータソースを MCP サーバー化し、ポリシーで許可した範囲（フォルダ・シート・行・列）だけを公開。決定的な制御と監査ログを備える。",
    },
    stack: ["MCP SDK", "React", "HeroUI", "Univer Sheets", "Node.js"],
  },
  {
    slug: "codegraph",
    title: "codegraph",
    lines: ["Code", "Graph"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Maps a codebase and its database into a queryable graph.",
      ja: "コードとデータベースを検索可能なグラフに変換。",
    },
    description: {
      en: "Static analysis builds a knowledge graph of functions, routes, pages and tables across six languages and four schema sources. Zero LLM calls, nothing leaves the machine. CLI plus an interactive viewer in Japanese and English.",
      ja: "6 言語のコードと 4 種類のスキーマを静的解析し、関数・ルート・画面・テーブルの関係をグラフ化。LLM 呼び出しゼロ、外部送信なし。CLI と日英対応のビューア付き。",
    },
    stack: ["Node.js", "Static analysis"],
  },
  {
    slug: "kyoten-map",
    title: "さくら会グループマップス",
    lines: ["Group", "Maps"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Interactive map of every clinic in the group.",
      ja: "グループ全拠点のインタラクティブマップ。",
    },
    description: {
      en: "Vector-tile map of the group's clinics with search, filters and clinic details, built for staff and patients on any screen size.",
      ja: "グループ各院をベクタータイル地図で表示。検索・絞り込み・医院詳細に対応し、どの画面サイズでも使える。",
    },
    stack: ["React", "TypeScript", "MapLibre GL", "HeroUI", "Framer Motion"],
  },
  {
    slug: "smiletype",
    title: "smiletype",
    lines: ["Smile", "Type"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Open-house companion for an orthodontic clinic.",
      ja: "矯正歯科の内覧会コンパニオンアプリ。",
    },
    description: {
      en: "Visitors scan a QR code and fill in a short check while touring; staff get the answers at the moments they talk to the visitor. Built for one-handed use on mobile data.",
      ja: "来場者は QR から館内を回りながら簡単なチェックに回答し、スタッフは対話のタイミングで回答を確認。片手操作・モバイル回線を前提に設計。",
    },
    stack: ["TypeScript", "React", "Load-tested"],
  },
  {
    slug: "job-portal",
    title: "Sakura Job Portal",
    lines: ["Sakura", "Job Portal"],
    kind: "professional",
    year: "2026",
    summary: {
      en: "Recruitment platform for Japanese and international hiring.",
      ja: "日本人・外国人採用のための求人プラットフォーム。",
    },
    description: {
      en: "Separate portals for job seekers, recruiters and admins on one real-time API, designed for large scale.",
      ja: "求職者・採用担当・管理者の 3 つのポータルを、リアルタイム API で連携。大規模運用を想定した設計。",
    },
    stack: ["React", "Express", "Socket.io", "MySQL", "Redis", "Docker"],
  },
  {
    slug: "appointment-ms",
    title: "Appointment Management System",
    lines: ["Appointment", "System"],
    kind: "personal",
    year: "2024",
    summary: {
      en: "Booking system with patient and admin panels.",
      ja: "患者用・管理者用パネルを備えた予約システム。",
    },
    description: {
      en: "Patients create accounts and book appointments; admins manage doctors and schedules. Image uploads via Cloudinary.",
      ja: "患者はアカウント作成と予約、管理者は医師とスケジュールを管理。画像は Cloudinary で管理。",
    },
    stack: ["MongoDB", "Express", "React", "Node.js", "Cloudinary"],
  },
  {
    slug: "auth-system",
    title: "Authentication System",
    lines: ["Auth", "System"],
    kind: "personal",
    year: "2025",
    summary: {
      en: "Register, log in and stay signed in — end to end.",
      ja: "登録・ログイン・ログイン維持までの認証フロー。",
    },
    description: {
      en: "Full authentication workflow with a React client and a Node.js/Express API on MySQL.",
      ja: "React クライアントと Node.js/Express + MySQL の API で構成した認証フロー。",
    },
    stack: ["React", "Axios", "Express", "MySQL", "Tailwind CSS"],
  },
  {
    slug: "book-inventory",
    title: "Book Inventory",
    lines: ["Book", "Inventory"],
    kind: "personal",
    year: "2024",
    summary: {
      en: "MERN CRUD app with search and two display modes.",
      ja: "検索と 2 種類の表示モードを持つ MERN の CRUD アプリ。",
    },
    description: {
      en: "Manage books with create, update and delete notifications, a search filter, and table or card views.",
      ja: "書籍の登録・更新・削除を通知付きで管理。検索フィルターとテーブル／カード表示に対応。",
    },
    stack: ["MongoDB", "Express", "React", "Node.js", "Tailwind CSS"],
  },
  {
    slug: "dynamic-docs",
    title: "Dynamic Docs",
    lines: ["Dynamic", "Docs"],
    kind: "personal",
    year: "2024",
    summary: {
      en: "Draggable document cards with Framer Motion.",
      ja: "Framer Motion でドラッグできるドキュメントカード。",
    },
    description: {
      en: "A small motion study: document cards you can drag around a bounded canvas.",
      ja: "モーションの習作。範囲内で自由にドラッグできるドキュメントカード。",
    },
    stack: ["React", "Framer Motion", "Tailwind CSS"],
  },
  {
    slug: "bank-site",
    title: "Modern Bank Website",
    lines: ["Modern", "Bank"],
    kind: "personal",
    year: "2024",
    summary: {
      en: "Responsive banking landing page.",
      ja: "レスポンシブな銀行のランディングページ。",
    },
    description: {
      en: "Marketing site for a fictional bank, built to practise responsive layout and component structure.",
      ja: "架空の銀行のサイト。レスポンシブレイアウトとコンポーネント設計の練習として制作。",
    },
    stack: ["React", "Tailwind CSS"],
  },
];
