# Architectural Patterns

This document describes the design patterns and conventions observed throughout the Mission Control codebase.

## Backend Patterns

### Tool Definition Pattern

Tools are defined separately from their implementation using a declarative structure with `allowed_callers` for Programmatic Tool Calling.

**Location**: `backend/services/tools.py:75-130`

Each tool definition includes:
- `name`: Tool identifier (matches implementation function name without `tool_` prefix)
- `description`: What the tool does and what it returns
- `input_schema`: JSON Schema for parameters with type validation
- `allowed_callers`: List enabling PTC (value: `["code_execution_20250825"]`)

**Example Pattern**:
```python
{
    "name": "get_team_members",
    "description": "Get team members...",
    "input_schema": {
        "type": "object",
        "properties": {...},
        "required": []
    },
    "allowed_callers": ["code_execution_20250825"]  # Enables PTC
}
```

This pattern enables Claude's code execution environment to call these tools directly.

### Tool Handler Registry

Implementation functions are mapped to tool names via a registry dictionary.

**Location**: `backend/services/tools.py:133-137`

**Pattern**:
- Implementation functions prefixed with `tool_` (e.g., `tool_get_team_members`)
- Registry maps API name to function: `"get_team_members": tool_get_team_members`
- All tools are async functions for consistent I/O handling

**Benefits**:
- Decouples tool names from implementation details
- Enables dynamic tool lookup during execution
- Type-safe tool invocation

### Service Layer Separation

Business logic lives in `backend/services/`, exposed via REST endpoints in `backend/routes/`.

**Pattern**:
- `services/tools.py:17-66` - Tool implementations (async functions)
- `routes/tools.py:32-57` - FastAPI route handlers wrapping service calls

**Benefits**:
- Services can be reused outside HTTP context (e.g., direct tool execution by PTC)
- Clear boundary between HTTP handling and business logic
- Easier testing of business logic in isolation

### Mock Data Layer

Centralized data with getter functions providing filtered access.

**Location**: `backend/data/mock_data.py:1-213`

**Pattern**:
- Module-level constants (TEAM_MEMBERS, PROJECTS, INCIDENTS, BUDGETS, etc.)
- Getter functions with optional filters (`get_team_members(department)`)
- Data generation functions for complex data (`generate_incidents()`, `generate_deployments()`)
- Seeded randomness for reproducibility (`random.seed(42)`)

**Available Data**:
- `TEAM_MEMBERS` (line 14): Employee records with manager hierarchy
- `PROJECTS` (line 43): Project metadata with team assignments
- `INCIDENTS` (line 108): Generated incident reports
- `BUDGETS` (line 111): Department budgets (allocated, spent, quarterly)
- `CUSTOMER_FEEDBACK` (line 120): Project NPS scores and trends
- `DEPLOYMENTS` (line 188): Deployment history with success/failure

**Unused Data**: BUDGETS, CUSTOMER_FEEDBACK, and DEPLOYMENTS are available but don't have corresponding tools yet (implementation task).

### Database Pattern

SQLAlchemy with dependency injection for session management.

**Location**: `backend/db/database.py:1-23`

**Components**:
- `engine`: SQLAlchemy engine with SQLite (`connect_args={"check_same_thread": False}`)
- `SessionLocal`: Session factory with autocommit/autoflush disabled
- `Base`: Declarative base for models (no models defined in starter)
- `get_db()`: Generator function yielding database sessions (FastAPI dependency)
- `init_db()`: Creates all tables from Base.metadata

**Usage Pattern**:
```python
from db import get_db

@router.get("/endpoint")
async def endpoint(db: Session = Depends(get_db)):
    # db session auto-closes after request
    pass
```

**Current State**: Database setup exists but no models defined (conversation persistence is an implementation task).

### Router Organization

Domain-based routers with consistent structure.

**Location**: `backend/routes/tools.py:20`

**Pattern**:
- Each domain has its own router with prefix and tags
- Routers imported and included in main app (`main.py:30`)
- Query parameters use FastAPI's `Query()` for documentation
- Consistent response format: `{"data": [...], "count": number}`

### Async/Await Consistency

All route handlers and service functions are async.

**Locations**:
- `services/tools.py:17,34,51` - All tool functions are async
- `routes/tools.py:24,32,41,50` - All route handlers are async

**Rationale**: Enables non-blocking I/O for future async operations (Claude API calls, database queries, etc.).

## Frontend Patterns

### Component Composition with forwardRef

UI components use React.forwardRef for ref forwarding and composability.

**Location**: `frontend/src/components/ui/card.jsx:4-57`

**Pattern**:
- All components accept `className` and spread `...props`
- Use `cn()` utility to merge Tailwind classes
- Set `displayName` for better debugging
- Export multiple related components from single file

**Example**:
```jsx
const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("rounded-xl border bg-card", className)}
    {...props}
  />
))
Card.displayName = "Card"
```

### Radix UI Wrapper Pattern

UI components wrap Radix UI primitives with custom styling.

**Locations**: `frontend/src/components/ui/`

**Pattern**:
- Import Radix primitives (e.g., `@radix-ui/react-scroll-area`)
- Wrap with styled versions using Tailwind classes
- Maintain Radix API while customizing appearance
- Use CSS variables for theming (e.g., `bg-card`, `text-foreground`)

### Utility-First Styling

Class name merging with clsx and tailwind-merge.

**Location**: `frontend/src/lib/utils.js:4-6`

```javascript
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
```

**Benefits**:
- Conditionally apply classes with clsx
- Resolve Tailwind class conflicts with twMerge
- Single utility for all className composition

### Environment Configuration

Runtime configuration via environment variables.

**Location**: `frontend/src/App.jsx:25`

**Pattern**:
- Use `import.meta.env.VITE_*` for Vite env vars
- Access at module level (not in functions)
- Prefix with `VITE_` to expose to client

**Example**:
```javascript
const apiUrl = import.meta.env.VITE_API_URL
```

### Component State Management

Local state with hooks, no global state library.

**Location**: `frontend/src/App.jsx:28-33`

**Pattern**:
- `useState` for component state
- `useEffect` for side effects (data fetching, auto-scroll)
- `useRef` for DOM references
- Props and state passed down component tree

**Current State**: Simple message array, needs enhancement for PTC (content blocks, streaming status, etc.).

### Async Data Fetching

Parallel API calls with Promise.all.

**Location**: `frontend/src/App.jsx:45-71`

**Pattern**:
- Fetch multiple endpoints in parallel
- Destructure all responses
- Handle errors with try/catch
- Update state after all data loaded

**Example**:
```javascript
const [teamRes, projectRes, incidentRes] = await Promise.all([
  fetch(`${apiUrl}/tools/team-members`),
  fetch(`${apiUrl}/tools/projects`),
  fetch(`${apiUrl}/tools/incidents`),
])
```

### Mock Response Pattern

Simulated async behavior using setTimeout (placeholder for PTC implementation).

**Location**: `frontend/src/App.jsx:83-90`

**Current Implementation**: Uses `setTimeout` to simulate AI response
**Needs Replacement**: Should be replaced with SSE streaming from backend

## Cross-Cutting Patterns

### Environment Variables

Separate .env files for frontend and backend with different prefixes.

**Backend**: Standard env vars loaded via `python-dotenv`
**Frontend**: Vite requires `VITE_` prefix for client-side exposure

**Security**: API keys stay server-side, only URLs/names exposed to frontend

### CORS Configuration

Backend configured to allow frontend origin.

**Location**: `backend/main.py:21-27`

**Configuration**:
- Single allowed origin from environment
- All methods and headers allowed
- Credentials enabled
- Configured via middleware

### API Response Format

Consistent response structure for tool endpoints.

**Pattern**: `{"data": array, "count": number}`

**Locations**:
- `routes/tools.py:38` - team-members response
- `routes/tools.py:46` - projects response
- `routes/tools.py:57` - incidents response

**Benefits**:
- Consistent client-side parsing
- Metadata for pagination (count)
- Easy array destructuring

### Lifespan Management

Database initialization on application startup.

**Location**: `backend/main.py:13-16`

**Pattern**:
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # Called on startup
    yield       # Application runs
    # Cleanup on shutdown (if needed)
```

Ensures database tables exist before first request.

## Implementation Gaps (Challenge Tasks)

### Backend
1. **Claude API Integration**: No Claude client exists yet (needs creation)
2. **SSE Streaming**: No streaming endpoint exists (needs implementation)
3. **Conversation Persistence**: No database models defined (needs models.py)
4. **Additional Tools**: BUDGETS, CUSTOMER_FEEDBACK, DEPLOYMENTS have no tools

### Frontend
1. **SSE Client**: No streaming client exists (needs creation)
2. **Enhanced Message Format**: Simple `{role, content}` needs content blocks
3. **Code Block Display**: No component for rendering Python code
4. **Tool Execution Visualization**: No real-time tool call display
5. **Conversation Management**: No conversation list or persistence

## Design Decisions to Make

### For PTC Implementation

**1. Where to call Claude API?**
- **Option A**: Backend-only (recommended for security, API key stays server-side)
- **Option B**: Frontend (simpler but exposes API key)

**2. How to stream responses?**
- **Option A**: Server-Sent Events (unidirectional, simpler)
- **Option B**: WebSockets (bidirectional, more complex)
- **Option C**: Polling (simplest but inefficient)

**3. When to save messages?**
- **Option A**: Incrementally during streaming (more resilient)
- **Option B**: After completion (simpler transactions)

**4. How to structure content blocks?**
- **Option A**: Flat array of blocks (simpler)
- **Option B**: Nested structure with metadata (more flexible)

## Recommended Patterns for Implementation

### Tool Execution Flow (PTC)
1. Frontend sends message → Backend API
2. Backend calls Claude with tools
3. Claude writes Python code using tools
4. Backend intercepts tool calls from code_execution
5. Backend executes tools via TOOL_HANDLERS
6. Backend sends results back to Claude
7. Claude continues processing
8. Backend streams final response to frontend

### Message Structure Enhancement
```javascript
{
  role: "assistant",
  content: "text summary",
  contentBlocks: [
    { type: "text", text: "..." },
    { type: "code", code: "...", language: "python" },
    { type: "tool_call", name: "...", input: {...}, result: {...} }
  ],
  status: "streaming" | "complete",
  timestamp: "ISO8601"
}
```

### Error Handling
- Tool execution errors should be captured and displayed
- Network errors should trigger retry mechanisms
- Validation errors should show user-friendly messages
