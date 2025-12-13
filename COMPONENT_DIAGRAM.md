# Component Architecture Diagram

## Component Hierarchy

```mermaid
flowchart TD
    A[market-grid<br/>Main Container] --> B[alert-banner<br/>Notifications]
    A --> C[ticker-subscription<br/>Ticker Management]
    A --> D[connection-control<br/>WebSocket Control]
    A --> E[data-grid<br/>VTable Display]
    
    C --> F[ticker-input<br/>Add Ticker Input]
    C --> G[ticker-tag<br/>Ticker Display]
    C --> H[ticker-suggestions<br/>Quick Add]
    
    style A fill:#007acc,stroke:#005999,color:#fff
    style B fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style C fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style D fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style E fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style F fill:#1e1e1e,stroke:#007acc,color:#fff
    style G fill:#1e1e1e,stroke:#007acc,color:#fff
    style H fill:#1e1e1e,stroke:#007acc,color:#fff
```

## Event Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant TickerInput
    participant TickerSubscription
    participant MarketGrid
    participant Backend
    
    User->>TickerInput: Enter ticker & press Enter
    TickerInput->>TickerSubscription: add-ticker event
    TickerSubscription->>TickerSubscription: Update state
    TickerSubscription->>MarketGrid: tickers-changed event
    MarketGrid->>Backend: invoke('update_subscriptions')
    Backend-->>MarketGrid: Subscription updated
    MarketGrid->>MarketGrid: Update grid data
```

## Component Communication

```mermaid
flowchart LR
    A[ticker-input] -->|add-ticker| B[ticker-subscription]
    C[ticker-tag] -->|remove-ticker| B
    D[ticker-suggestions] -->|suggestion-selected| B
    B -->|tickers-changed| E[market-grid]
    F[connection-control] -->|url-changed| E
    F -->|toggle-connection| E
    E -->|records| G[data-grid]
    E -->|messages| H[alert-banner]
    
    style A fill:#1e1e1e,stroke:#007acc,color:#fff
    style C fill:#1e1e1e,stroke:#007acc,color:#fff
    style D fill:#1e1e1e,stroke:#007acc,color:#fff
    style B fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style F fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style E fill:#007acc,stroke:#005999,color:#fff
    style G fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style H fill:#2d2d2d,stroke:#3d3d3d,color:#fff
```

## Component Responsibilities

```mermaid
mindmap
  root((Components))
    Main Container
      market-grid
        WebSocket lifecycle
        Data streaming
        State coordination
    Feature Components
      ticker-subscription
        Ticker management
        Add/remove logic
      connection-control
        URL input
        Connect/disconnect
      data-grid
        VTable wrapper
        Grid updates
      alert-banner
        Notifications
        Error display
    UI Components
      ticker-input
        Text input
        Validation
      ticker-tag
        Display ticker
        Remove button
      ticker-suggestions
        Quick add
        Filtering
```

## Data Flow

```mermaid
flowchart TD
    A[WebSocket Server] -->|Market Data| B[market-grid]
    B -->|Decode & Process| C{Filter by<br/>Subscribed Tickers}
    C -->|Update| D[marketMap]
    D -->|Convert to Array| E[gridRecords]
    E -->|Pass as Prop| F[data-grid]
    F -->|Render| G[VTable]
    
    H[User Input] -->|Add/Remove| I[ticker-subscription]
    I -->|Event| B
    B -->|Update Backend| A
    
    style A fill:#4a4a4a,stroke:#666,color:#fff
    style B fill:#007acc,stroke:#005999,color:#fff
    style F fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style G fill:#1e1e1e,stroke:#007acc,color:#fff
    style I fill:#2d2d2d,stroke:#3d3d3d,color:#fff
```

## Component Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Initialized: Component Created
    Initialized --> Connected: User Clicks Connect
    Connected --> Streaming: WebSocket Open
    Streaming --> Processing: Data Received
    Processing --> Streaming: Update Grid
    Streaming --> Disconnected: User Clicks Disconnect
    Disconnected --> Connected: User Clicks Connect
    Disconnected --> [*]: Component Destroyed
    
    note right of Streaming
        market-grid manages
        WebSocket connection
    end note
    
    note right of Processing
        data-grid updates
        VTable instance
    end note
```

## File Organization

```mermaid
flowchart TD
    A[src/components/] --> B[Main Container]
    A --> C[Feature Components]
    A --> D[UI Components]
    A --> E[Utilities]
    
    B --> B1[market-grid.ts]
    B --> B2[market-grid.test.ts]
    
    C --> C1[ticker-subscription.ts]
    C --> C2[connection-control.ts]
    C --> C3[data-grid.ts]
    C --> C4[alert-banner.ts]
    
    D --> D1[ticker-input.ts]
    D --> D2[ticker-tag.ts]
    D --> D3[ticker-suggestions.ts]
    
    E --> E1[index.ts]
    E --> E2[README.md]
    
    style A fill:#007acc,stroke:#005999,color:#fff
    style B fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style C fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style D fill:#2d2d2d,stroke:#3d3d3d,color:#fff
    style E fill:#2d2d2d,stroke:#3d3d3d,color:#fff
```
