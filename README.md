# University of Lahore (UOL) - Smart Campus Lost & Found Portal

A full-stack, dynamic Lost & Found web portal built for **University of Lahore (UOL)** students, faculty, and campus staff. Built with Node.js, Express, persistent JSON storage (`data.json`), and a responsive vanilla HTML/CSS/JavaScript frontend powered by the `fetch()` API.

---

## Architecture & Project Structure

```text
.
├── public/
│   └── index.html      # Responsive UOL-themed frontend using fetch() API
├── server.js           # Node.js + Express REST API & static file server
├── data.json           # Persistent JSON item store (pre-populated with UOL items)
├── test.js             # Automated API integration tests
├── package.json        # Dependencies and npm scripts (start, test)
├── Dockerfile          # Container image configuration (port 3000)
├── .dockerignore       # Docker build context exclusions
├── Jenkinsfile         # CI/CD pipeline (Checkout -> Install -> Test -> Build -> Deploy)
└── README.md           # Setup, API, Docker, and Jenkins documentation
```

### REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/items` | List all items (supports `?status=`, `?category=`, `?location=`, `?q=`) and live stats |
| `POST` | `/api/items` | Create a new Lost or Found report and persist it to `data.json` |
| `PATCH` | `/api/items/:id/claim` | Mark an item as `Claimed / Resolved` with an optional verification note |
| `DELETE` | `/api/items/:id` | Remove an item entry from memory and `data.json` |
| `GET` | `/api/health` | Service health check |

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run automated API tests**
   ```bash
   npm test
   ```

3. **Start the portal**
   ```bash
   npm start
   ```
   Open `http://localhost:3000` in your browser. All new reports, claims, and deletions persist across refreshes in `data.json`.

---

## Docker Deployment

1. **Build the Docker image**
   ```bash
   docker build -t uol-lost-and-found-portal .
   ```

2. **Run the container on port 3000**
   ```bash
   docker run -d --name uol-lost-found-app -p 3000:3000 uol-lost-and-found-portal
   ```

3. **Verify running container**
   ```bash
   curl http://localhost:3000/api/health
   ```

---

## Jenkins CI/CD Pipeline

The included `Jenkinsfile` defines five automated stages:

1. **Checkout**: Pulls the latest source code from your Git repository.
2. **Install Dependencies**: Runs `npm install` inside the Jenkins workspace.
3. **Run Tests**: Executes `npm test` (`node test.js`) to validate all REST API endpoints and JSON persistence.
4. **Build Docker Image**: Builds and tags `uol-lost-and-found-portal:${BUILD_NUMBER}` and `:latest`.
5. **Deploy Container**: Replaces any existing container and runs the updated image exposed on port `3000`.
