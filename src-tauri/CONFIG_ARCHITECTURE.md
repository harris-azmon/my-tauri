# Configuration System Architecture

## System Overview

```mermaid
flowchart TD
    A[Application Startup] --> B[Load Configuration]
    B --> C{Config Valid?}
    C -->|No| D[Print Error & Exit]
    C -->|Yes| E[Initialize App]
    E --> F[Run Application]
    
    B --> G[Layer 1: default.toml]
    B --> H[Layer 2: environment.toml]
    B --> I[Layer 3: Environment Variables]
    
    G --> J[Merge Configs]
    H --> J
    I --> J
    J --> K[Deserialize to AppConfig]
    K --> L[Validate]
    L --> C
    
    style A fill:#4CAF50,color:#fff
    style D fill:#f44336,color:#fff
    style E fill:#2196F3,color:#fff
    style F fill:#4CAF50,color:#fff
```

## Configuration Loading Flow

```mermaid
sequenceDiagram
    participant App as Application
    participant Lazy as Lazy Static
    participant Loader as Config Loader
    participant Files as Config Files
    participant Env as Environment
    participant Validator as Validator
    
    App->>Lazy: Access get_config()
    Lazy->>Loader: Load configuration
    Loader->>Files: Read default.toml
    Files-->>Loader: Base config
    Loader->>Files: Read {env}.toml
    Files-->>Loader: Env overrides
    Loader->>Env: Read APP__* variables
    Env-->>Loader: Env overrides
    Loader->>Loader: Merge all sources
    Loader->>Loader: Deserialize to AppConfig
    Loader->>Validator: Validate config
    
    alt Valid Configuration
        Validator-->>Loader: OK
        Loader-->>Lazy: AppConfig instance
        Lazy-->>App: &'static AppConfig
    else Invalid Configuration
        Validator-->>Loader: Error
        Loader->>App: Print error & exit(1)
    end
```

## Layered Configuration Merge

```mermaid
flowchart LR
    A[default.toml] -->|Base| D[Merged Config]
    B[environment.toml] -->|Override| D
    C[Environment Variables] -->|Override| D
    D --> E[AppConfig Struct]
    
    style A fill:#90CAF9
    style B fill:#64B5F6
    style C fill:#2196F3,color:#fff
    style D fill:#1976D2,color:#fff
    style E fill:#0D47A1,color:#fff
```

## Environment Variable Mapping

```mermaid
flowchart TD
    A[APP__UI__UPDATE_INTERVAL_MS=50] --> B[Split by __]
    B --> C[APP, UI, UPDATE_INTERVAL_MS]
    C --> D[Navigate struct hierarchy]
    D --> E[config.ui.update_interval_ms]
    E --> F[Parse to u64]
    F --> G[Assign value: 50]
    
    style A fill:#FFF9C4
    style G fill:#4CAF50,color:#fff
```

## Type Safety Flow

```mermaid
flowchart TD
    A[Configuration Source] --> B[config crate]
    B --> C[Serde Deserialize]
    C --> D{Type Match?}
    D -->|Yes| E[AppConfig Struct]
    D -->|No| F[Compilation Error]
    E --> G[Type-Safe Access]
    
    style E fill:#4CAF50,color:#fff
    style F fill:#f44336,color:#fff
    style G fill:#2196F3,color:#fff
```

## Configuration Structure

```mermaid
classDiagram
    class AppConfig {
        +AppSettings app
        +DatabentoConfig databento
        +WebSocketConfig websocket
        +UiConfig ui
        +LoggingConfig logging
        +load() AppConfig
        +validate() Result
        +get_databento_api_key() Option~String~
        +is_debug() bool
        +is_production() bool
    }
    
    class AppSettings {
        +String name
        +String version
        +String environment
        +bool debug
    }
    
    class DatabentoConfig {
        +Option~String~ api_key
        +String dataset
        +String schema
        +u64 timeout_secs
        +bool auto_reconnect
        +u32 max_reconnect_attempts
    }
    
    class WebSocketConfig {
        +String default_url
        +u64 timeout_secs
        +bool use_tls
        +u64 ping_interval_secs
    }
    
    class UiConfig {
        +u64 update_interval_ms
        +usize max_display_records
        +Vec~String~ default_tickers
        +WindowConfig window
    }
    
    class WindowConfig {
        +u32 width
        +u32 height
        +bool resizable
        +String title
    }
    
    class LoggingConfig {
        +String level
        +bool file_enabled
        +Option~String~ file_path
        +bool console_enabled
    }
    
    AppConfig --> AppSettings
    AppConfig --> DatabentoConfig
    AppConfig --> WebSocketConfig
    AppConfig --> UiConfig
    AppConfig --> LoggingConfig
    UiConfig --> WindowConfig
```

## Validation Flow

```mermaid
flowchart TD
    A[AppConfig Loaded] --> B[validate]
    B --> C{timeout_secs > 0?}
    C -->|No| D[Error: Invalid timeout]
    C -->|Yes| E{log_level valid?}
    E -->|No| F[Error: Invalid log level]
    E -->|Yes| G{window size > 0?}
    G -->|No| H[Error: Invalid window size]
    G -->|Yes| I[Validation Passed]
    
    D --> J[Application Exit]
    F --> J
    H --> J
    I --> K[Continue Startup]
    
    style D fill:#f44336,color:#fff
    style F fill:#f44336,color:#fff
    style H fill:#f44336,color:#fff
    style I fill:#4CAF50,color:#fff
    style K fill:#2196F3,color:#fff
```

## Environment Selection

```mermaid
flowchart TD
    A[Start] --> B{APP_ENV set?}
    B -->|Yes| C[Use APP_ENV]
    B -->|No| D{RUN_MODE set?}
    D -->|Yes| E[Use RUN_MODE]
    D -->|No| F[Default: development]
    
    C --> G[Load {env}.toml]
    E --> G
    F --> G
    
    G --> H{File exists?}
    H -->|Yes| I[Merge with default.toml]
    H -->|No| J[Use default.toml only]
    
    I --> K[Apply env vars]
    J --> K
    
    style C fill:#2196F3,color:#fff
    style E fill:#2196F3,color:#fff
    style F fill:#FFC107
    style I fill:#4CAF50,color:#fff
```

## Access Pattern

```mermaid
flowchart LR
    A[Application Code] --> B[get_config]
    B --> C[Lazy Static]
    C --> D{Initialized?}
    D -->|No| E[Load & Validate]
    D -->|Yes| F[Return Reference]
    E --> G{Valid?}
    G -->|No| H[Exit]
    G -->|Yes| I[Store in Static]
    I --> F
    F --> J[&'static AppConfig]
    J --> K[Type-Safe Access]
    
    style H fill:#f44336,color:#fff
    style K fill:#4CAF50,color:#fff
```

## Integration Points

```mermaid
flowchart TD
    A[AppConfig] --> B[databento_client.rs]
    A --> C[lib.rs]
    A --> D[Frontend via Tauri]
    
    B --> E[API Key]
    B --> F[Dataset]
    B --> G[Timeout]
    
    C --> H[UI Update Interval]
    C --> I[Default Tickers]
    
    D --> J[get_app_config]
    D --> K[get_default_tickers]
    D --> L[get_default_websocket_url]
    
    style A fill:#0D47A1,color:#fff
    style B fill:#1976D2,color:#fff
    style C fill:#1976D2,color:#fff
    style D fill:#1976D2,color:#fff
```

## Deployment Scenarios

```mermaid
flowchart TD
    A[Deployment] --> B{Environment?}
    
    B -->|Development| C[dev.toml]
    B -->|Staging| D[staging.toml]
    B -->|Production| E[prod.toml]
    
    C --> F[Fast updates<br/>Debug logging<br/>Short timeouts]
    D --> G[Prod-like<br/>Info logging<br/>Medium timeouts]
    E --> H[Stable<br/>Warn logging<br/>Long timeouts]
    
    F --> I[+ Env Vars]
    G --> I
    H --> I
    
    I --> J[Final Config]
    
    style C fill:#4CAF50,color:#fff
    style D fill:#FF9800,color:#fff
    style E fill:#f44336,color:#fff
    style J fill:#2196F3,color:#fff
```

## Error Handling

```mermaid
stateDiagram-v2
    [*] --> Loading: Start
    Loading --> Parsing: Read files
    Parsing --> Merging: Parse success
    Parsing --> Error: Parse failed
    Merging --> Deserializing: Merge success
    Deserializing --> Validating: Deserialize success
    Deserializing --> Error: Type mismatch
    Validating --> Ready: Valid
    Validating --> Error: Invalid
    Ready --> [*]: Continue
    Error --> Exit: Print error
    Exit --> [*]: exit(1)
    
    note right of Error
        Fail Fast:
        - Clear error message
        - Stack trace
        - Exit immediately
    end note
```

## Performance Characteristics

```mermaid
flowchart LR
    A[First Access] -->|~5-10ms| B[Load & Parse]
    B --> C[Validate]
    C --> D[Store in Static]
    D --> E[Subsequent Access]
    E -->|~0ns| F[Direct Reference]
    
    style A fill:#FFC107
    style B fill:#FF9800,color:#fff
    style E fill:#4CAF50,color:#fff
    style F fill:#4CAF50,color:#fff
```

## Summary

### Key Architectural Decisions

1. **Lazy Static Initialization**
   - Single load at first access
   - Thread-safe
   - Zero runtime overhead

2. **Fail Fast Validation**
   - Validate at startup
   - Exit on error
   - Clear error messages

3. **Layered Merging**
   - Base → Environment → Env Vars
   - Last source wins
   - Predictable behavior

4. **Type Safety**
   - Serde deserialization
   - Compile-time checking
   - No runtime parsing

5. **Environment Awareness**
   - Multiple environment files
   - Automatic selection
   - Easy switching

### Benefits

- ✅ **Performance**: Single load, zero overhead
- ✅ **Safety**: Type-checked, validated
- ✅ **Flexibility**: Easy overrides
- ✅ **Clarity**: Self-documenting
- ✅ **Reliability**: Fail fast

**Production-ready configuration system! 🚀**
