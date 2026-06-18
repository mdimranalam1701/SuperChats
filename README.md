# Chat System

A production-grade, cross-platform real-time messaging application built with **React Native** (frontend) and **Node.js + Express + Socket.io + MongoDB** (backend).

## Architecture

```
┌─────────────────────────────┐
│   React Native (iOS/Android)│
│   Zustand · React Navigation│
│   FlashList · Socket.io-cli │
└──────────┬──────┬───────────┘
           │      │
      HTTP REST   WS/WSS
           │      │
┌──────────▼──────▼───────────┐
│      Express API Server      │
│   JWT Auth · Zod Validation  │
│      Socket.io Gateway       │
└──────────┬──────┬───────────┘
           │      │
     MongoDB      AWS S3
   (Mongoose)   (Presigned URLs)
```

## Project Structure

```
chat-system/
├── backend/                    # Node.js + Express API
│   ├── src/
│   │   ├── config/             # DB connection, env config
│   │   ├── controllers/        # Auth, User, Conversation, Message, Media
│   │   ├── middleware/          # JWT auth, rate limiter, Zod validation
│   │   ├── models/             # Mongoose schemas (User, Conversation, Message)
│   │   ├── routes/             # REST API route definitions
│   │   ├── services/           # S3 presigned URL service
│   │   ├── socket/             # Socket.io gateway (real-time events)
│   │   ├── types/              # TypeScript interfaces & Express augmentation
│   │   ├── utils/              # Error classes, response helpers
│   │   ├── app.ts              # Express app factory
│   │   └── index.ts            # Server bootstrap + graceful shutdown
│   └── package.json
│
├── frontend/                   # React Native (Expo)
│   ├── src/
│   │   ├── api/                # Axios client, interceptors, token management
│   │   ├── components/         # ConversationItem, MessageBubble, TypingIndicator
│   │   ├── hooks/              # useSocketListeners (event → store wiring)
│   │   ├── navigation/         # AppNavigator (auth/tabs/chat stacks)
│   │   ├── screens/
│   │   │   ├── auth/           # LoginScreen, RegisterScreen
│   │   │   ├── tabs/           # ChatsScreen, StatusScreen, SettingsScreen
│   │   │   └── chat/           # ChatRoomScreen, NewConversationScreen
│   │   ├── socket/             # Socket.io client, emit helpers
│   │   ├── store/              # Zustand stores (auth, conversation, message)
│   │   ├── theme/              # Colors, spacing, typography tokens
│   │   └── types/              # Shared TypeScript types
│   ├── App.tsx                 # Root component
│   ├── app.json                # Expo config
│   └── package.json
│
├── .env.example                # Environment variable template
├── .gitignore
└── package.json                # Monorepo root (npm workspaces)
```
│   ├── src/
│   │   ├── config/             # Env config & DB connection
│   │   ├── controllers/        # Business logic
│   │   ├── middleware/          # Auth, validation, error handling
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # REST endpoints
│   │   ├── services/           # S3, notification services
│   │   ├── socket/             # Socket.io event handlers
│   │   ├── types/              # TypeScript interfaces
│   │   ├── utils/              # Helpers
│   │   ├── app.ts              # Express app configuration
│   │   └── index.ts            # Server entry point
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                   # React Native (Expo)
│   ├── src/
│   │   ├── api/                # HTTP client & endpoints
│   │   ├── components/         # Reusable UI components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── navigation/         # React Navigation setup
│   │   ├── screens/            # Screen components
│   │   ├── store/              # Zustand state stores
│   │   ├── theme/              # Colors, typography, spacing
│   │   ├── types/              # TypeScript types
│   │   └── utils/              # Helpers
│   ├── App.tsx
│   ├── app.json
│   ├── package.json
│   └── tsconfig.json
│
├── package.json                # Workspace root
├── .env.example                # Environment template
└── README.md
```

## Quick Start

```bash
# 1. Clone & install
git clone <repo-url>
cd chat-system
cp .env.example .env          # Edit with your values
npm install                    # Installs both workspaces

# 2. Start MongoDB (Docker recommended)
docker run -d --name chat-mongo -p 27017:27017 mongo:7

# 3. Start backend
npm run dev:backend            # Runs on :3000

# 4. Start frontend (separate terminal)
npm run dev:frontend           # Expo dev server on :8081
```

## API Endpoints

| Method | Endpoint                          | Auth | Description              |
|--------|-----------------------------------|------|--------------------------|
| POST   | /api/v1/auth/register             | No   | Register new user        |
| POST   | /api/v1/auth/login                | No   | Login & get tokens       |
| POST   | /api/v1/auth/refresh              | No   | Refresh access token     |
| POST   | /api/v1/auth/logout               | Yes  | Invalidate session       |
| GET    | /api/v1/users/me                  | Yes  | Get current user profile |
| PATCH  | /api/v1/users/profile             | Yes  | Update profile           |
| GET    | /api/v1/users/search?q=           | Yes  | Search users             |
| GET    | /api/v1/conversations             | Yes  | List conversations       |
| POST   | /api/v1/conversations             | Yes  | Create conversation      |
| GET    | /api/v1/conversations/:id         | Yes  | Get conversation detail  |
| GET    | /api/v1/messages/:conversationId  | Yes  | Get messages (paginated) |
| GET    | /api/v1/media/presign             | Yes  | Get S3 presigned URL     |

## Socket Events

| Direction   | Event               | Payload                         |
|-------------|---------------------|---------------------------------|
| Client →    | `join_room`         | conversationId                  |
| Client →    | `leave_room`        | conversationId                  |
| Client →    | `send_message`      | conversationId, body, type      |
| Client →    | `typing_indicator`  | conversationId, isTyping        |
| Client →    | `mark_read`         | conversationId, messageIds      |
| Server →    | `receive_message`   | Full message object             |
| Server →    | `user_typing`       | userId, conversationId, isTyping|
| Server →    | `user_online`       | userId, status                  |
| Server →    | `error`             | message, code                   |

## License

MIT
