# 1. Especificação de Requisitos — Sistema RoadPulse

## 1.1 Personas (Derivadas da Elicitação no Character.ai)
* **Diogo Almeida (Cliente Empresarial / Stakeholder Externo):** Gestor de operações numa empresa cliente que utiliza o software diariamente; pretende submeter ideias sem recorrer a e-mails soltos, votar em melhorias, comentar detalhes e acompanhar um *roadmap* público.
* **Sofia Martins (Product Owner / Product Manager):** Responsável por centralizar pedidos dispersos, evitar duplicados, priorizar funcionalidades com apoio de IA, gerar *User Stories* e planear *sprints* e *releases*.
* **Rafael Costa (Software Developer):** Programador da equipa técnica que consulta as *User Stories* e critérios de aceitação atribuídos ao *sprint* atual, atualiza o estado de execução e regista o progresso até ao lançamento.

## 1.2 Requisitos Funcionais (RF) e Não-Funcionais (RNF)
* **RF01 — Gestão e Versionamento de Pedidos:** Submissão de pedidos de funcionalidades com categorias e *tags*, pesquisa/filtragem avançada e histórico de edições (*versioning*) sempre que um pedido é alterado.
* **RF02 — Priorização Híbrida e IA:** Votação pública por utilizadores, pontuação manual de impacto vs. esforço pelo *Product Owner* e sugestões automáticas de prioridade assistidas por IA.
* **RF03 — Gestão de Product e Sprint Backlog:** Criação do *Product Backlog*, definição de *Sprint Backlogs*, gestão de estados (`Submitted`, `Under Review`, `Planned`, `In Progress`, `Released`, `Rejected`) e atribuição de carga às equipas.
* **RF04 — Product Roadmap Visual e Releases:** Representação visual por fases/trimestres, planeamento de *releases*, definição de *milestones* e mapeamento de dependências entre funcionalidades.
* **RF05 — Engenharia de Requisitos Assistida:** Geração automática de *User Stories* a partir de pedidos aprovados, gestão de critérios de aceitação e rastreabilidade até à implementação.
* **RF06 — Colaboração:** Espaços de trabalho por produto (*workspaces*), comentários, menções (`@utilizador`) e notificações de mudança de estado.
* **RF07 — Dashboards e Métricas de Engenharia:** Cálculo automático de pedidos submetidos, aprovados vs. rejeitados, funcionalidades por *release*, *lead time*, *cycle time*, carga da equipa e progresso do *roadmap*.
* **RNF01 — Arquitetura Modular:** Separação estrita entre camada de apresentação (SPA), lógica de negócio (API REST) e persistência relacional.
* **RNF02 — Segurança e Controlo de Acessos:** Autenticação via token (JWT) com permissões diferenciadas por perfil (`Client`, `ProductOwner`, `Developer`).
* **RNF03 — Desempenho:** Tempo de resposta médio inferior a 300 ms nas operações de filtragem, votação e cálculo de métricas.
* **RNF04 — Rastreabilidade e CI/CD:** Ligação direta entre requisitos, código versionado em Git e *pipeline* automatizada de *build* e testes.

## 1.3 User Stories
1. **US01 (Submissão):** Como *Cliente*, quero submeter um pedido de funcionalidade com título, descrição, categoria e *tags*, para que a equipa de produto registe a minha necessidade. *(Critérios: formulário validado, atribuição automática de versão `v1`, estado inicial `Submitted`.)*
2. **US02 (Pesquisa e Votação):** Como *Cliente*, quero pesquisar, filtrar por categoria/estado e votar em pedidos existentes, para evitar duplicados e destacar o que tem maior procura. *(Critérios: contador atualizado em tempo real, limite de 1 voto por utilizador/pedido.)*
3. **US03 (Versionamento e Discussão):** Como *Utilizador*, quero comentar pedidos com menções (`@nome`) e consultar o histórico de edições do pedido, para acompanhar a evolução da especificação. *(Critérios: cada edição guarda snapshot anterior com data e autor.)*
4. **US04 (Priorização IA e Matriz):** Como *Product Owner*, quero avaliar impacto vs. esforço e obter uma sugestão de prioridade gerada por IA, para ordenar o *backlog* com base em dados. *(Critérios: cálculo automático de score ponderado e justificação textual da IA.)*
5. **US05 (Geração de User Stories):** Como *Product Owner*, quero gerar automaticamente *User Stories* e critérios de aceitação a partir de um pedido aprovado, para acelerar a preparação do *sprint*. *(Critérios: geração no formato "Como/Quero/Para" ligada ao ID do pedido original.)*
6. **US06 (Gestão de Backlog):** Como *Product Owner*, quero mover pedidos aprovados para o *Product Backlog* e alterar o seu estado e etiquetas, para manter o ciclo de vida organizado.
7. **US07 (Planeamento de Sprints):** Como *Product Owner*, quero alocar funcionalidades a um *Sprint* e atribuir equipas/programadores, para equilibrar a carga de trabalho.
8. **US08 (Roadmap e Dependências):** Como *Product Owner*, quero visualizar um *roadmap* temporal com *milestones* e definir dependências entre funcionalidades, para prevenir bloqueios de entrega.
9. **US09 (Gestão de Releases):** Como *Product Owner*, quero agrupar funcionalidades numa *Release* com data alvo e acompanhar a percentagem de conclusão, para comunicar entregas aos clientes.
10. **US10 (Dashboard de Métricas):** Como *Product Owner*, quero consultar gráficos de pedidos aprovados/rejeitados, *lead time*, *cycle time* e carga da equipa, para medir a eficiência da engenharia.

---

# 2. Arquitetura de Sistema

## 2.1 Justificação do Estilo Arquitetural
O sistema adota uma **Arquitetura Cliente-Servidor em 3 Camadas (3-Tier Layered Architecture) orientada a serviços RESTful**:
* **Camada de Apresentação (Front-End SPA):** Desenvolvida em **React (Vite)**, oferece uma interface reativa com 8+ ecrãs especializados sem recarregamento de página, comunicando exclusivamente via HTTP/JSON.
* **Camada de Aplicação e Negócio (Back-End REST API):** Implementada em **Node.js + Express**, encapsula regras de autorização, versionamento de pedidos, cálculo de *lead/cycle time* e um adaptador modular para serviços de IA (geração de *User Stories* e *scoring* de prioridade).
* **Camada de Persistência (Base de Dados Relacional):** **SQLite** com esquema normalizado, garantindo integridade referencial entre pedidos, versões, votos, *user stories*, *sprints* e *releases* com configuração imediata e portátil.
* **Vantagens:** Alta modularidade (cada módulo funcional possui rotas e controladores isolados), facilidade de escalabilidade horizontal da API *stateless* e testabilidade automatizada em CI/CD.

## 2.2 Diagrama de Arquitetura (Mermaid)
```mermaid
flowchart TB
    subgraph Client["Camada de Apresentação (React SPA)"]
        UI1["Portal de Pedidos & Votação"]
        UI2["Matriz de Priorização & IA"]
        UI3["Backlog & Sprint Planner"]
        UI4["Roadmap Visual & Releases"]
        UI5["Dashboard de Métricas"]
    end

    subgraph Server["Camada de Aplicação (Node.js / Express REST API)"]
        Auth["Auth & RBAC Middleware (JWT)"]
        FeatCtrl["Feature & Versioning Controller"]
        PriorCtrl["Prioritization & AI Adapter"]
        PlanCtrl["Backlog, Sprint & Roadmap Service"]
        MetricsCtrl["Engineering Metrics Engine"]
    end

    subgraph External["Serviços Externos"]
        AIService["AI Engine (User Story & Priority Generator)"]
    end

    subgraph Data["Camada de Persistência (SQLite)"]
        DB[("Base de Dados Relacional\n(Users, Features, Versions,\nStories, Sprints, Releases)")]
    end

    Client -->|"HTTPS / REST JSON"| Auth
    Auth --> FeatCtrl
    Auth --> PriorCtrl
    Auth --> PlanCtrl
    Auth --> MetricsCtrl

    PriorCtrl -->|"Prompt / Heurística"| AIService
    FeatCtrl --> DB
    PriorCtrl --> DB
    PlanCtrl --> DB
    MetricsCtrl --> DB
```

---

# 3. Design da Base de Dados (Esquema Relacional)

* **`users`:** `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `role` (`Client`, `ProductOwner`, `Developer`), `team_name`, `created_at`
* **`workspaces`:** `id` (PK), `name`, `description`, `created_at`
* **`features`:** `id` (PK), `workspace_id` (FK), `author_id` (FK), `release_id` (FK, nullable), `sprint_id` (FK, nullable), `title`, `description`, `category`, `tags`, `status` (`Submitted`, `Under Review`, `Planned`, `In Progress`, `Released`, `Rejected`), `impact_score` (1–10), `effort_score` (1–10), `ai_priority_score` (float), `ai_rationale`, `current_version` (int), `created_at`, `approved_at`, `started_at`, `released_at`
* **`feature_versions`:** `id` (PK), `feature_id` (FK), `edited_by` (FK), `version_number`, `title`, `description`, `change_note`, `created_at`
* **`votes`:** `id` (PK), `feature_id` (FK), `user_id` (FK), `created_at` (UNIQUE `feature_id, user_id`)
* **`comments`:** `id` (PK), `feature_id` (FK), `user_id` (FK), `content`, `mentions`, `created_at`
* **`user_stories`:** `id` (PK), `feature_id` (FK), `title`, `story_text`, `acceptance_criteria`, `story_points`, `status` (`To Do`, `In Progress`, `Done`), `generated_by_ai` (boolean)
* **`sprints`:** `id` (PK), `name`, `goal`, `start_date`, `end_date`, `status` (`Planned`, `Active`, `Completed`)
* **`releases`:** `id` (PK), `version_tag`, `title`, `milestone_name`, `target_date`, `status` (`Planned`, `In Progress`, `Released`)
* **`feature_dependencies`:** `id` (PK), `feature_id` (FK), `depends_on_feature_id` (FK), `dependency_type` (`Blocks`, `RelatesTo`)

---

# 4. Modelação UML (4 Diagramas Obrigatórios)

## 4.1 Diagrama de Casos de Uso
```mermaid
flowchart LR
    Client(["Cliente / Stakeholder"])
    PO(["Product Owner"])
    Dev(["Programador"])

    subgraph RoadPulse["Sistema RoadPulse"]
        UC1(["Submeter Pedido de Funcionalidade"])
        UC2(["Pesquisar, Filtrar e Votar"])
        UC3(["Comentar e Mencionar Utilizadores"])
        UC4(["Editar e Versionar Pedido"])
        UC5(["Priorizar com Impacto/Esforço e IA"])
        UC6(["Gerar User Stories Automaticamente"])
        UC7(["Gerir Product e Sprint Backlog"])
        UC8(["Planear Roadmap, Milestones e Releases"])
        UC9(["Consultar Dashboard e Métricas"])
        UC10(["Atualizar Estado de Implementação"])
    end

    Client --> UC1
    Client --> UC2
    Client --> UC3
    Client --> UC8

    PO --> UC2
    PO --> UC3
    PO --> UC4
    PO --> UC5
    PO --> UC6
    PO --> UC7
    PO --> UC8
    PO --> UC9

    Dev --> UC3
    Dev --> UC7
    Dev --> UC10
```

## 4.2 Diagrama de Classes
```mermaid
classDiagram
    class User {
        +int id
        +string name
        +string email
        +string role
        +string teamName
        +login()
        +voteFeature(featureId)
    }

    class Workspace {
        +int id
        +string name
        +string description
        +getFeatures()
    }

    class Feature {
        +int id
        +string title
        +string description
        +string category
        +string tags
        +string status
        +int impactScore
        +int effortScore
        +float aiPriorityScore
        +int currentVersion
        +datetime createdAt
        +datetime startedAt
        +datetime releasedAt
        +editFeature(newData, userId)
        +calculateLeadTime()
        +calculateCycleTime()
    }

    class FeatureVersion {
        +int id
        +int versionNumber
        +string title
        +string description
        +string changeNote
        +datetime createdAt
    }

    class UserStory {
        +int id
        +string title
        +string storyText
        +string acceptanceCriteria
        +int storyPoints
        +string status
        +bool generatedByAi
    }

    class Sprint {
        +int id
        +string name
        +string goal
        +date startDate
        +date endDate
        +string status
        +getWorkload()
    }

    class Release {
        +int id
        +string versionTag
        +string title
        +string milestoneName
        +date targetDate
        +string status
        +getCompletionRate()
    }

    class Comment {
        +int id
        +string content
        +string mentions
        +datetime createdAt
    }

    Workspace "1" --> "*" Feature : contains
    User "1" --> "*" Feature : submits
    User "1" --> "*" Comment : writes
    Feature "1" *-- "*" FeatureVersion : tracks history
    Feature "1" *-- "*" UserStory : decomposes into
    Feature "1" *-- "*" Comment : has
    Feature "*" --> "0..1" Sprint : assigned to
    Feature "*" --> "0..1" Release : scheduled in
    Feature "*" --> "*" Feature : depends on
```

## 4.3 Diagrama de Atividades (Ciclo de Vida do Pedido até à Release)
```mermaid
flowchart TD
    Start((Início)) --> Submit["Cliente submete Pedido de Funcionalidade"]
    Submit --> SaveV1["Sistema regista Pedido (v1) no Portal"]
    SaveV1 --> Community["Comunidade vota, comenta e adiciona contexto"]
    Community --> Triage["Product Owner analisa Pedido e executa Priorização IA"]
    Triage --> Decision{"Pedido Aprovado?"}
    Decision -- "Não" --> Reject["Atualizar estado para Rejected e notificar autor"]
    Reject --> End((Fim))
    Decision -- "Sim" --> Approve["Atualizar estado para Planned"]
    Approve --> GenStories["Gerar User Stories e Critérios de Aceitação via IA"]
    GenStories --> SprintAssign["Alocar Feature e User Stories a um Sprint e Equipa"]
    SprintAssign --> DevWork["Equipa desenvolve e atualiza estado para In Progress"]
    DevWork --> ReleaseMap["Associar Feature a uma Release e Milestone no Roadmap"]
    ReleaseMap --> Done["Marcar como Released e atualizar Métricas (Lead/Cycle Time)"]
    Done --> End
```

## 4.4 Diagrama de Sequência (Aprovação, Geração IA de User Stories e Alocação a Sprint)
```mermaid
sequenceDiagram
    actor PO as Product Owner
    participant UI as Prioritization & Backlog UI
    participant API as Express REST API
    participant AI as AI Generator Module
    participant DB as SQLite Database

    PO->>UI: Seleciona pedido e clica "Aprovar & Gerar User Stories"
    UI->>API: POST /api/features/:id/generate-stories
    activate API
    API->>DB: SELECT * FROM features WHERE id = :id
    DB-->>API: Dados da Feature (título, descrição, categoria)
    API->>AI: generateUserStories(featureData)
    activate AI
    AI-->>API: Lista de User Stories + Acceptance Criteria
    deactivate AI
    API->>DB: INSERT INTO user_stories (...)
    API->>DB: UPDATE features SET status = 'Planned', approved_at = NOW()
    DB-->>API: Confirmação de escrita
    API-->>UI: 201 Created (User Stories + Feature atualizada)
    deactivate API
    UI-->>PO: Exibe User Stories geradas prontas para alocar ao Sprint
```