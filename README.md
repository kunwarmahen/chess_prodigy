# Chess Prodigy

A full-stack chess learning application with AI-powered move suggestions, multiplayer gameplay, and player progression tracking.

## What Was Built

### Core Features
- **Real-time Multiplayer Chess** - Play against other players with WebSocket-powered live updates
- **AI Move Suggestions** - Stockfish engine analysis with Ollama-generated explanations
- **Player Progression** - ELO rating system, levels (Beginner → Master), win/loss tracking
- **Challenge System** - Send and accept challenges with other players
- **Leaderboard** - Global rankings and player statistics
- **Progress Analytics** - Track improvement over time with detailed game history

### Tech Stack

**Frontend:**
- React web app (chess-frontend)
- Expo/React Native mobile app (chess-mobile)
- Socket.io client for real-time gameplay
- chess.js for move validation

**Backend:**
- Node.js + Express + Socket.io
- PostgreSQL database with Prisma ORM
- Redis for caching
- Stockfish chess engine for analysis
- Ollama + Qwen 2.5 for AI move explanations
- JWT authentication

**Infrastructure:**
- Docker Compose orchestration
- PostgreSQL, Redis, Ollama containers
- GPU support for local LLM inference

## Project Structure

```
chess_prodigy/
├── chess-backend/          # Node.js backend server
│   ├── src/
│   │   ├── index.ts       # Main server + Socket.io setup
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Stockfish & Ollama integration
│   │   └── utils/         # Rating calculations, helpers
│   └── prisma/
│       └── schema.prisma  # Database schema
├── chess-frontend/         # React web application
│   └── src/
│       ├── App.js
│       └── pages/         # Game, leaderboard, profile pages
├── chess-mobile/           # Expo mobile app
├── docker-compose.yml      # Container orchestration
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose (or Podman)
- (Optional) NVIDIA GPU for faster AI inference

### 1. Start Infrastructure Services

```bash
# Start PostgreSQL, Redis, and Ollama
docker-compose up -d postgres redis ollama

# Pull the Qwen 2.5 model (first time only)
docker exec chess_ollama ollama pull qwen2.5

# Verify services are running
docker-compose ps
```

### 2. Setup Backend

```bash
cd chess-backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env  # Edit with your settings

# Run database migrations
npx prisma migrate dev

# Start backend server
npm run dev  # Development mode
# OR
npm run build && npm start  # Production mode
```

Backend runs on: `http://localhost:3000`

### 3. Setup Web Frontend

```bash
cd chess-frontend

# Install dependencies
npm install

# Start development server
npm start
```

Web app runs on: `http://localhost:3001`

### 4. Setup Mobile App (Optional)

```bash
cd chess-mobile

# Install dependencies
npm install

# Start Expo
npx expo start

# Scan QR code with Expo Go app on your phone
```

## Environment Configuration

Create a `.env` file in `chess-backend/` with:

```env
# Database
DATABASE_URL="postgresql://chess_user:chess_password@localhost:5432/chess_db"

# Auth
JWT_SECRET="your_super_secret_jwt_key_change_in_production"

# Services
REDIS_URL="redis://localhost:6379"
OLLAMA_URL="http://localhost:11434"
OLLAMA_MODEL="qwen2.5"
STOCKFISH_PATH="/usr/games/stockfish"

# Frontend
FRONTEND_URL="http://localhost:3001"
```

## Using Docker Compose (Full Stack)

Run everything with Docker:

```bash
# Start all services (backend, postgres, redis, ollama)
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop all services
docker-compose down

# Reset database
docker-compose down -v  # Removes volumes
```

## Key API Endpoints

```
POST   /api/auth/register    - Create new user account
POST   /api/auth/login       - Login and get JWT token
GET    /api/users/me         - Get current user profile
GET    /api/leaderboard      - Get top players
POST   /api/challenges       - Send a challenge
GET    /api/games/:id        - Get game details
```

## WebSocket Events

```javascript
// Client → Server
socket.emit('join_game', { gameId, userId })
socket.emit('make_move', { gameId, move })
socket.emit('request_suggestion', { gameId, moveId })

// Server → Client
socket.on('game_update', (gameState) => { ... })
socket.on('move_made', (move) => { ... })
socket.on('suggestion_ready', (suggestions) => { ... })
socket.on('game_ended', (result) => { ... })
```

## Database Schema

**Main Tables:**
- `Users` - Player profiles, ratings, stats
- `Games` - Match records, AI settings, results
- `Moves` - Individual moves with timestamps
- `Suggestions` - AI-generated better moves
- `Challenges` - Challenge invitations
- `ProgressLog` - Game-by-game analytics
- `PlayerStats` - Cached statistics

**View Database:**
```bash
npx prisma studio  # Opens GUI at localhost:5555
```

## Features Guide

### Playing a Game
1. Register/login to get authenticated
2. Create a new game or accept a challenge
3. Make moves on the chess board
4. Enable AI suggestions to get Stockfish analysis
5. View explanations for better moves
6. Complete game to update ratings

### AI Suggestions
- Stockfish analyzes position (depth 24)
- Top 3 better moves shown if available
- Ollama generates human-readable explanations
- Optional text-to-speech commentary
- Can be toggled by each player independently

### Rating System
- Starts at 1200 ELO
- Updates after each game completion
- Levels: BEGINNER (0-1399) → INTERMEDIATE (1400-1799) → ADVANCED (1800-2199) → MASTER (2200+)

### Challenges
- Send challenges to any player
- Challenges expire after 24 hours
- Choose color assignment (white/black/random)
- Instant game creation on acceptance

## Development Tools

```bash
# Backend
npm run dev                 # Start with hot reload
npm run build              # Compile TypeScript
npx prisma studio          # Database GUI
npx prisma migrate dev     # Create migration

# Frontend
npm start                  # React dev server
npm test                   # Run tests
npm run build              # Production build

# Docker
docker-compose logs -f     # View all logs
docker exec -it chess_backend sh   # Enter container
```

## Performance Tuning

**Stockfish Analysis Speed:**
- Adjust depth in `chess-backend/src/services/analysis.ts`
- Lower depth (15-20) = faster, less accurate
- Higher depth (25-30) = slower, more accurate

**Ollama Model:**
- Default: Qwen 2.5 (good balance)
- Faster: Mistral 7B or Phi-3
- Smarter: Llama 3.1 or Qwen2.5 14B

**Database:**
- Indexes already configured for common queries
- Use Redis for active game state caching
- Regular backups recommended

## Troubleshooting

**Backend won't start:**
```bash
# Check if database is ready
docker exec chess_postgres pg_isready

# Check backend logs
docker-compose logs backend
```

**Ollama model not found:**
```bash
docker exec chess_ollama ollama pull qwen2.5
docker exec chess_ollama ollama list  # Verify
```

**WebSocket connection fails:**
- Ensure backend URL matches in frontend config
- Check CORS settings in backend
- Verify backend is running

**Database migration errors:**
```bash
# Reset database
docker-compose down -v
docker-compose up -d postgres
npx prisma migrate dev
```

## Deployment

### NAS/Home Server Deployment

```bash
# Copy project to NAS
scp -r chess_prodigy user@nas-ip:/path/to/apps/

# SSH to NAS and start
ssh user@nas-ip
cd /path/to/apps/chess_prodigy
docker-compose up -d

# Access from local network
# Backend: http://nas-ip:3000
# Frontend: http://nas-ip:3001
```

### Production Considerations
- Change JWT_SECRET to strong random value
- Use proper PostgreSQL credentials
- Enable HTTPS with reverse proxy (nginx/caddy)
- Set NODE_ENV=production
- Configure backups for PostgreSQL data
- Monitor resource usage (Ollama can be memory-intensive)

## License

This project uses:
- Chess.js (MIT)
- Stockfish (GPL)
- Ollama (MIT)
- React & React Native (MIT)
- Prisma (Apache 2.0)

## Credits

Built with:
- [Chess.js](https://github.com/jhlywa/chess.js) - Chess logic
- [Stockfish](https://stockfishchess.org/) - Chess engine
- [Ollama](https://ollama.ai) - Local LLM
- [Socket.io](https://socket.io/) - Real-time communication
- [Prisma](https://www.prisma.io/) - Database ORM
- [Expo](https://expo.dev/) - React Native framework

## Support

For issues and questions:
1. Check logs: `docker-compose logs -f`
2. Verify all services running: `docker-compose ps`
3. Review environment configuration
4. Check database with: `npx prisma studio`
