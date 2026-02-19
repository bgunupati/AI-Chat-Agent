# AI Agent Application

A full-stack AI Agentic application with chat, document upload, code generation, and health monitoring — powered by **llama3.2:3B-Q4_0** running on Docker Desktop.

---

## Architecture

```
┌─────────────────┐       ┌──────────────────┐       ┌───────────────────────┐
│   React Frontend │──────▶│  Node.js Backend  │──────▶│  Docker Desktop       │
│   (Port 3000)    │       │   (Port 3001)      │       │  llama3.2:3B-Q4_0    │
│                  │       │   SQLite DB        │       │  (Port 12434)         │
└─────────────────┘       └──────────────────┘       └───────────────────────┘
```

---

## Prerequisites

- **Node.js** 18+
- **Docker Desktop** for Windows (with the llama3.2:3B-Q4_0 model running)
- **VS Code** (recommended)

---

## Setup: llama3.2:3B Model on Docker Desktop

The application connects to the **llama3.2:3B-Q4_0** model via Docker Desktop's built-in model runner (NOT Ollama).

### Step 1: Enable Docker Desktop AI Models
1. Open Docker Desktop
2. Go to **Settings** → **Features in Development** → Enable **AI/ML Models**
3. Or use Docker Desktop's built-in model support

### Step 2: Run the model
```bash
# Using Docker Desktop's model runner
docker model run llama3.2:3B-Q4_0

# The model exposes an OpenAI-compatible API on:
# http://localhost:12434/v1
```

### Step 3: Verify the model is running
```bash
curl http://localhost:12434/v1/models
# Should return a list including llama3.2:3B-Q4_0
```

---

## Option 1: Run Locally (VS Code / Development)

### Backend Setup
```bash
cd backend
npm install
# Configure .env if needed (defaults are set)
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
npm start
```

### Access
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health
- **Model Health**: http://localhost:3001/api/health/model

---

## Option 2: Run with Docker Compose (Recommended)

```bash
# From the project root
docker-compose up --build

# Or in detached mode
docker-compose up --build -d

# Stop
docker-compose down

# Stop and remove volumes (reset data)
docker-compose down -v
```

### Access
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

---

## API Endpoints

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Application health |
| GET | `/api/health/model` | LLM model health & status |
| GET | `/api/health/stats` | System statistics |
| GET | `/api/health/model/history` | Health check history |

### Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/chat/conversations` | List all conversations |
| POST | `/api/chat/conversations` | Create conversation |
| GET | `/api/chat/conversations/:id/messages` | Get messages |
| POST | `/api/chat/conversations/:id/messages` | Send message |
| POST | `/api/chat/conversations/:id/stream` | Stream response (SSE) |
| DELETE | `/api/chat/conversations/:id` | Delete conversation |

### Documents
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload document |
| GET | `/api/documents` | List documents |
| GET | `/api/documents/:id/content` | Get document text |
| DELETE | `/api/documents/:id` | Delete document |

### Code Generation
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/code` | List generated code |
| POST | `/api/code/generate` | Generate code from prompt |
| POST | `/api/code/:id/build` | Build/validate code |
| POST | `/api/code/:id/package` | Package code to ZIP |
| GET | `/api/code/:id/download` | Download package |

### Learnings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/learnings` | List LLM learnings |
| POST | `/api/learnings` | Add learning |
| DELETE | `/api/learnings/:id` | Delete learning |

---

## Features

### ✅ AI Chat
- Persistent conversation history in SQLite
- Full markdown rendering with syntax highlighting
- Code block copy buttons
- Document context injection
- Auto-learning extraction from conversations

### ✅ Document Upload
- PDF, DOCX, TXT, Markdown, Code files
- Text extraction for AI context
- Use documents as chat context

### ✅ Code Generation
- Generate code from natural language prompts
- Syntax validation (JS, Python, etc.)
- Package generated code as downloadable ZIP

### ✅ Health Monitoring
- Real-time model health badge in UI
- Auto-refresh every 15 seconds
- Response time tracking
- Health history logs in DB

### ✅ Dark/Light Theme
- Toggle in top-right corner
- Preference saved in localStorage

### ✅ Persistent Learning
- LLM extracts key learnings from conversations
- Learnings injected into future conversations as context

---

## Configuration

### Backend `.env`
```env
PORT=3001
OPENAI_BASE_URL=http://localhost:12434/v1   # Docker Desktop model URL
OPENAI_API_KEY=not-required
MODEL_NAME=llama3.2:3B-Q4_0
MODEL_HEALTH_URL=http://localhost:12434/health
DB_PATH=./data/agent.db
UPLOAD_DIR=./uploads
GENERATED_DIR=./generated
FRONTEND_URL=http://localhost:3000
```

### Frontend `.env`
```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_MODEL_NAME=llama3.2:3B-Q4_0
```

---

## VS Code Tips

1. Open the **root folder** (`ai-agent-app`) in VS Code
2. Install recommended extensions: **REST Client**, **SQLite Viewer**
3. Use the integrated terminal to run backend and frontend separately
4. The `uuid` package is needed in frontend - run `npm install uuid` if missing

---

## Troubleshooting

### Model shows "Offline"
- Ensure Docker Desktop model runner is active
- Check: `curl http://localhost:12434/v1/models`
- Verify the model name matches exactly: `llama3.2:3B-Q4_0`

### CORS errors
- Ensure backend is running on port 3001
- Check `FRONTEND_URL` in backend `.env`

### SQLite errors on Docker
- Check that the `data/` volume is mounted properly
- The `better-sqlite3` package compiles natively — ensure Docker image has build tools

### Docker Desktop model base URL
If your Docker Desktop model runs on a different port, update:
```env
OPENAI_BASE_URL=http://localhost:YOUR_PORT/v1
MODEL_HEALTH_URL=http://localhost:YOUR_PORT/health
```
