# Smart Equation Solver & Graph Analyzer

A full-stack web application designed so students can enter any supported polynomial equation, click **SOLVE**, and automatically receive a complete step-by-step solution, equation analysis, root verification, interactive Plotly.js graph, Argand-plane complex root plot, and derivative-based graph analysis.

## Technology Stack

### Frontend (`frontend/`)
- **React.js** + **Vite**
- **Tailwind CSS** (`@tailwindcss/vite`)
- **Framer Motion** (subtle accessible animations)
- **Lucide React** icons
- **KaTeX** for mathematical formula rendering
- **Plotly.js** (`plotly.js-dist-min`) for interactive polynomial and Argand-plane graphs

### Backend (`backend/`)
- **Python 3.11+** + **FastAPI** + **Uvicorn**
- **SymPy** for exact symbolic parsing, factoring, solving, derivatives, and verification
- **NumPy** for polynomial evaluation and numerical companion-matrix roots
- **SciPy** (`scipy.optimize.brentq`) for real-root bracket refinement

## Project Structure

```text
MATHS/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── .env                     # Local environment config (gitignored)
│   ├── requirements.txt
│   ├── tests/
│   │   └── test_engine.py       # Unit & mathematical validation suite
│   └── app/
│       ├── main.py              # FastAPI app, CORS, router registration
│       ├── config.py            # Environment settings
│       ├── routes/              # health.py, equations.py
│       ├── schemas/             # Pydantic request/response schemas
│       ├── services/            # equation_service.py orchestration
│       ├── solvers/             # analyzer, factorization, substitution,
│       │                        # symmetrical, numerical, graphical,
│       │                        # graph_analyzer, verifier
│       └── utils/               # Safe recursive-descent parser & SymPy helpers
└── frontend/
    ├── .env.example
    ├── .env                     # Local environment config (gitignored)
    ├── index.html
    ├── package.json
    ├── vite.config.js           # Vite + Tailwind + /api dev proxy
    └── src/
        ├── App.jsx              # Navigation, live solver & 4-method showcase state
        ├── main.jsx
        ├── components/          # ui/, methods/ (4 distinct method layouts),
        │                        # SidebarNav, EquationEditor, InteractiveGraph,
        │                        # MiniPlotlyGraph, MethodShowcaseCard, FourMethodsSection,
        │                        # GraphAnalysisPanel, ArgandPlaneGraph,
        │                        # NormalizedEquationPanel, BackendOfflineBanner,
        │                        # MathFormula, StatusBadge, BrandLogo
        ├── data/                # Navigation, 4-method configs & optional examples
        ├── hooks/               # useBackendHealth.js
        ├── layouts/             # MainLayout.jsx
        ├── pages/               # HomePage, EquationSolverPage, SolvingMethodsPage,
        │                        # GraphAnalysisPage, AboutPage
        ├── services/            # api.js
        ├── styles/              # index.css
        └── utils/               # Safe BigInt-rational input parser & KaTeX formatter
```

## REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status & SymPy / NumPy / SciPy versions |
| `POST` | `/api/equations/analyze` | Degree, structure, coefficients, missing terms, reciprocal / anti-reciprocal classification |
| `POST` | `/api/equations/solve` | Full solve (Factorization, Substitution `y = x + 1/x`, Symmetry, Numerical), verification, graph points, and derivative graph analysis |
| `POST` | `/api/equations/verify` | Independent substitution of computed or custom candidate roots into original `P(x)` |
| `POST` | `/api/equations/graph` | NumPy curve points, real roots, and turning-point markers for any `[x_min, x_max]` |
| `POST` | `/api/equations/graph-analysis` | `P'(x)`, `P''(x)`, intercepts, extrema, inflection points, intervals, even/odd symmetry, and end behaviour |

## Installation & Running Locally

### 1. Backend (from `backend/`)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health: `http://127.0.0.1:8000/api/health`

### 2. Frontend (from `frontend/`)
```powershell
npm install
npm run dev
```
- App URL: `http://127.0.0.1:5173`
  - Home Dashboard: `http://127.0.0.1:5173/`
  - Equation Solver: `http://127.0.0.1:5173/solver`
  - Four Solving Methods:
    - `http://127.0.0.1:5173/methods/factorization`
    - `http://127.0.0.1:5173/methods/substitution`
    - `http://127.0.0.1:5173/methods/symmetrical`
    - `http://127.0.0.1:5173/methods/numerical`
  - Graph Analysis: `http://127.0.0.1:5173/graphs`
  - About Project: `http://127.0.0.1:5173/about`

## Tests & Production Build

```powershell
# Backend test suite (from project root)
$env:PYTHONPATH="backend"
backend\.venv\Scripts\python.exe -m unittest backend.tests.test_engine -v

# Frontend production build
cd frontend
npm run build
```
