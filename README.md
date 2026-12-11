# RoadPulse — Feature Request & Product Roadmap Management System

Projeto desenvolvido no âmbito da unidade curricular de **Engenharia de Software (2026/27)** da **Universidade da Beira Interior (UBI)**.

O **RoadPulse** centraliza a recolha de pedidos de funcionalidades, votação pela comunidade, versionamento de especificações, priorização assistida por IA, geração automática de *User Stories*, planeamento de *sprints*, *roadmap* visual com dependências, gestão de *releases* e métricas de engenharia (*Lead Time*, *Cycle Time*, carga de equipa).

---

## Arquitetura do Sistema

O sistema segue uma **Arquitetura Cliente-Servidor em 3 Camadas (3-Tier Layered Architecture) orientada a serviços RESTful**:

1. **Camada de Apresentação (`./frontend`):** SPA em **React + Vite** (porta `5173`) com proxy `/api` → `http://localhost:4000`.
2. **Camada de Aplicação e Negócio (`./backend`):** API REST em **Node.js + Express** (porta `4000`) com autenticação JWT, versionamento automático, motor de métricas e adaptador heurístico/IA.
3. **Camada de Persistência (`backend/roadpulse.sqlite`):** Base de dados relacional **SQLite** via `sql.js` com 10 tabelas normalizadas e *seed* automático no arranque.

Documentação técnica e diagramas UML:
- Especificação de Requisitos, Arquitetura, Esquema Relacional e Diagramas UML: [`02_Requirements_Architecture_UML.md`](./02_Requirements_Architecture_UML.md)
- Diagramas exportados: [`diagrams/`](./diagrams/)

---

## Mapeamento das 8 Interfaces Especializadas (além da Autenticação)

| # | Ecrã | Ficheiro | Requisitos Funcionais |
|---|---|---|---|
| **1** | Portal de Pedidos & Votação | `frontend/src/screens/PortalScreen.jsx` | **RF01, RF02, RF06** — Submissão (`v1`), pesquisa/filtragem e votação única |
| **2** | Detalhe, Versionamento & Discussão | `frontend/src/screens/DetailScreen.jsx` | **RF01, RF06** — Histórico de edições (`feature_versions`), comentários e `@menções` |
| **3** | Matriz de Priorização & Triagem IA | `frontend/src/screens/MatrixScreen.jsx` | **RF02, RF05** — Matriz 2×2 Impacto vs. Esforço, *score* IA e geração de *User Stories* |
| **4** | Product Backlog & User Stories | `frontend/src/screens/BacklogScreen.jsx` | **RF03, RF05** — Gestão *inline* de estado/tags e rastreabilidade de *User Stories* |
| **5** | Planeamento de Sprints & Carga | `frontend/src/screens/SprintsScreen.jsx` | **RF03** — Criação de *sprints*, carga por programador e alocação rápida |
| **6** | Product Roadmap Visual & Dependências | `frontend/src/screens/RoadmapScreen.jsx` | **RF04** — Fases por *release/milestone* e gestão de dependências (`Blocks` / `RelatesTo`) |
| **7** | Gestão de Releases & Milestones | `frontend/src/screens/ReleasesScreen.jsx` | **RF04** — Criação de *releases*, associação de features e percentagem de conclusão |
| **8** | Dashboard de Métricas de Engenharia | `frontend/src/screens/MetricsScreen.jsx` | **RF07** — *Lead Time*, *Cycle Time*, aprovados vs. rejeitados, progresso e carga |

*(Além dos 8 ecrãs acima, o sistema inclui o modal de Autenticação **Login / Registo** em `frontend/src/components/AuthModal.jsx`.)*

---

## Credenciais de Demonstração

A base de dados é populada automaticamente no primeiro arranque com 4 utilizadores (password para todos: **`123456`**):

- **Product Owner:** `sofia@roadpulse.io` (*Sofia Martins*)
- **Cliente / Stakeholder:** `diogo@clientcorp.pt` (*Diogo Almeida*)
- **Programador:** `rafael@roadpulse.io` (*Rafael Costa*)
- **Programador:** `tiago@roadpulse.io` (*Tiago Deusdado*)

---

## Como Executar Localmente

### 1. Back-End REST API (`http://localhost:4000`)
```bash
cd backend
npm install
npm start
```

### 2. Testes Automatizados do Back-End (`node:test`)
```bash
cd backend
npm test
```

### 3. Front-End React + Vite (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

Para gerar o *bundle* de produção do front-end:
```bash
cd frontend
npm run build
```

---

## Transparência sobre Ferramentas de IA

Em conformidade com as diretrizes do projeto:
- **Character.ai:** Utilizado na fase de elicitação de requisitos e definição de personas e cenários (*Diogo Almeida*, *Sofia Martins* e *Rafael Costa*).
- **Assistente de Código IA:** Utilizado como ferramenta de apoio à implementação modular da API REST, interface React, testes automatizados e refatoração.
