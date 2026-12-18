# Abipesca - System Design

```mermaid
graph TB
    subgraph Clients
        Browser["🖥️ Browser"]
        MobileApp["📱 Mobile App<br/>.NET MAUI (legado)"]
    end

    subgraph Docker["Docker Network (abipesca-network)"]

        subgraph Nginx["Nginx :80"]
            direction LR
            AdminSPA["React SPA<br/>/admin"]
            ProxyOwn["/api/abipesca/ →"]
            ProxyNews["/api/nnews/ →"]
            ProxyBazzuca["/api/bazzuca/ →"]
        end

        subgraph APIs["Backend APIs (.NET 8)"]
            AbipescaAPI["Abipesca API :8080<br/>Auth · Users · Roles · Storage"]
            NNewsAPI["NNews API :8080 (legado)<br/>Articles · Categories · Tags"]
            BazzucaAPI["Bazzuca API :8080 (legado)<br/>Clients · Posts · Calendar"]
        end

        subgraph Data["Data Layer"]
            Postgres[("PostgreSQL 16<br/>Database: abipesca<br/>:5432")]
        end

    end

    subgraph External["External Services"]
        MailerSend["MailerSend<br/>Email"]
        S3["S3 / DigitalOcean Spaces<br/>File Storage"]
    end

    Browser -->|HTTP :80| Nginx
    MobileApp -->|HTTP :80| Nginx

    ProxyOwn --> AbipescaAPI
    ProxyNews --> NNewsAPI
    ProxyBazzuca --> BazzucaAPI

    AbipescaAPI -->|EF Core| Postgres
    NNewsAPI -->|Npgsql/EF Core| Postgres
    BazzucaAPI -->|Npgsql/EF Core| Postgres

    AbipescaAPI --> MailerSend
    AbipescaAPI --> S3

    NNewsAPI -.->|valida o JWT emitido<br/>pela Abipesca API| AbipescaAPI
    BazzucaAPI -.->|valida o JWT emitido<br/>pela Abipesca API| AbipescaAPI

    style Nginx fill:#203e64,color:#fff
    style AbipescaAPI fill:#0693e3,color:#fff
    style NNewsAPI fill:#32373c,color:#fff
    style BazzucaAPI fill:#32373c,color:#fff
    style Postgres fill:#336791,color:#fff
    style AdminSPA fill:#61dafb,color:#000
```

## Build Pipeline (Nginx Dockerfile - Multi-stage)

```mermaid
graph LR
    B["nnews-react<br/>npm run build"] --> C["bazzuca-react<br/>npm run build"]
    C --> D["frontend/<br/>npm run build"]
    D --> E["Nginx<br/>serves frontend/dist at /admin"]

    style B fill:#0693e3,color:#fff
    style C fill:#0693e3,color:#fff
    style D fill:#61dafb,color:#000
    style E fill:#203e64,color:#fff
```

## Frontend Provider Architecture

```mermaid
graph TD
    App["App"] --> Router["BrowserRouter<br/>basename=/admin"]
    Router --> AuthProvider["AuthProvider (próprio)<br/>Auth + JWT Token"]
    AuthProvider --> NewsProvider["NNewsProvider<br/>authHeaders from useAuth()"]
    NewsProvider --> BazzucaProvider["BazzucaProvider<br/>authHeaders from useAuth()"]
    BazzucaProvider --> Routes["Routes<br/>ProtectedRoute"]

    style AuthProvider fill:#0693e3,color:#fff
    style NewsProvider fill:#0693e3,color:#fff
    style BazzucaProvider fill:#0693e3,color:#fff
    style Routes fill:#ff6900,color:#fff
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 · Vite 7 · TypeScript 5.9 · Tailwind 3.4 |
| UI Libraries | lucide-react · sonner · react-quill-new · @radix-ui/react-dialog |
| Backend APIs | .NET 8 · ASP.NET Core |
| Database | PostgreSQL 16 · Npgsql · EF Core |
| Auth | JWT emitido pela Abipesca API (secret compartilhado com as APIs legadas) |
| Mobile | .NET MAUI (legado) |
| Infrastructure | Docker · Nginx · docker-compose |
| External | MailerSend · S3 (DigitalOcean Spaces) |
