# 股票投资组合管理系统 - 数据库设计与实现

## 1. 数据库Schema概览

### 1.1 数据库选择
- **主要数据库**: PostgreSQL (Vercel Postgres)
- **ORM工具**: Prisma
- **备份策略**: 每日自动备份 + 手动快照

### 1.2 核心表结构

#### Users 表
```sql
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,
  last_login_at TIMESTAMP
);

-- 索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);
```

#### PortfolioVersion 表
```sql
CREATE TABLE portfolio_versions (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(36) NOT NULL,
  version_number INTEGER NOT NULL,
  version_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  is_snapshot BOOLEAN DEFAULT FALSE,

  CONSTRAINT fk_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT unique_user_version
    UNIQUE (user_id, version_number)
);

-- 索引
CREATE INDEX idx_portfolio_versions_user_id ON portfolio_versions(user_id);
CREATE INDEX idx_portfolio_versions_created_at ON portfolio_versions(created_at);
```

#### StockHoldings 表
```sql
CREATE TABLE stock_holdings (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_version_id VARCHAR(36) NOT NULL,
  stock_code VARCHAR(20) NOT NULL,
  stock_name VARCHAR(100),
  quantity DECIMAL(15,4) NOT NULL CHECK (quantity > 0),
  category VARCHAR(50) DEFAULT '其他',
  cost_basis DECIMAL(15,4),
  currency VARCHAR(3) DEFAULT 'CNY',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_portfolio_version
    FOREIGN KEY (portfolio_version_id) REFERENCES portfolio_versions(id) ON DELETE CASCADE,
  CONSTRAINT unique_stock_per_version
    UNIQUE (portfolio_version_id, stock_code)
);

-- 索引
CREATE INDEX idx_stock_holdings_portfolio_version_id ON stock_holdings(portfolio_version_id);
CREATE INDEX idx_stock_holdings_stock_code ON stock_holdings(stock_code);
CREATE INDEX idx_stock_holdings_category ON stock_holdings(category);
```

#### StockPriceHistory 表
```sql
CREATE TABLE stock_price_history (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_code VARCHAR(20) NOT NULL,
  date DATE NOT NULL,
  open_price DECIMAL(10,4),
  close_price DECIMAL(10,4),
  high_price DECIMAL(10,4),
  low_price DECIMAL(10,4),
  volume BIGINT,
  currency VARCHAR(3) DEFAULT 'CNY',
  data_source VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT unique_stock_date
    UNIQUE (stock_code, date)
);

-- 索引
CREATE INDEX idx_stock_price_history_stock_code ON stock_price_history(stock_code);
CREATE INDEX idx_stock_price_history_date ON stock_price_history(date);
CREATE INDEX idx_stock_price_history_stock_date ON stock_price_history(stock_code, date);
```

#### StockSearchCache 表
```sql
CREATE TABLE stock_search_cache (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  search_query VARCHAR(100) NOT NULL,
  results JSONB NOT NULL,
  result_count INTEGER,
  expired_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT unique_search_query
    UNIQUE (search_query)
);

-- 索引
CREATE INDEX idx_stock_search_cache_query ON stock_search_cache(search_query);
CREATE INDEX idx_stock_search_cache_expired_at ON stock_search_cache(expired_at);
```

#### AssetValueHistory 表 (计算结果缓存)
```sql
CREATE TABLE asset_value_history (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_version_id VARCHAR(36) NOT NULL,
  total_value DECIMAL(15,4) NOT NULL,
  calculation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  holdings_count INTEGER DEFAULT 0,

  CONSTRAINT fk_portfolio_version_value
    FOREIGN KEY (portfolio_version_id) REFERENCES portfolio_versions(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_asset_value_history_portfolio_version_id ON asset_value_history(portfolio_version_id);
CREATE INDEX idx_asset_value_history_calculation_date ON asset_value_history(calculation_date);
```

## 2. Prisma Schema定义

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Model definitions
model User {
  id             String             @id @default(cuid())
  email          String             @unique
  name           String?
  passwordHash   String             @map("password_hash")
  createdAt      DateTime           @default(now()) @map("created_at")
  updatedAt      DateTime           @updatedAt @map("updated_at")
  isActive       Boolean            @default(true) @map("is_active")
  emailVerified  Boolean            @default(false) @map("email_verified")
  lastLoginAt    DateTime?          @map("last_login_at")

  // Relations
  portfolioVersions PortfolioVersion[]

  @@index([email])
  @@index([createdAt])
  @@map("users")
}

model PortfolioVersion {
  id            String         @id @default(cuid())
  userId        String         @map("user_id")
  versionNumber Int            @map("version_number")
  versionName   String?        @map("version_name")
  createdAt     DateTime       @default(now()) @map("created_at")
  updatedAt     DateTime       @updatedAt @map("updated_at")
  notes         String?        @db.Text
  isSnapshot    Boolean        @default(false) @map("is_snapshot")

  // Relations
  user            User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  stockHoldings   StockHolding[]
  assetValueHistory AssetValueHistory[]

  @@unique([userId, versionNumber])
  @@index([userId])
  @@index([createdAt])
  @@map("portfolio_versions")
}

model StockHolding {
  id                   String            @id @default(cuid())
  portfolioVersionId   String            @map("portfolio_version_id")
  stockCode            String            @map("stock_code")
  stockName            String?           @map("stock_name")
  quantity             Decimal           @db.Decimal(15, 4)
  category             String            @default("其他")
  costBasis            Decimal?          @map("cost_basis") @db.Decimal(15, 4)
  currency             String            @default("CNY")
  createdAt            DateTime          @default(now()) @map("created_at")
  updatedAt            DateTime          @updatedAt @map("updated_at")

  // Relations
  portfolioVersion PortfolioVersion @relation(fields: [portfolioVersionId], references: [id], onDelete: Cascade)

  @@unique([portfolioVersionId, stockCode])
  @@index([portfolioVersionId])
  @@index([stockCode])
  @@index([category])
  @@map("stock_holdings")
}

model StockPriceHistory {
  id           String    @id @default(cuid())
  stockCode    String    @map("stock_code")
  date         DateTime  @db.Date
  openPrice    Decimal?  @map("open_price") @db.Decimal(10, 4)
  closePrice   Decimal?  @map("close_price") @db.Decimal(10, 4)
  highPrice    Decimal?  @map("high_price") @db.Decimal(10, 4)
  lowPrice     Decimal?  @map("low_price") @db.Decimal(10, 4)
  volume       BigInt?
  currency     String    @default("CNY")
  dataSource   String?   @map("data_source")
  createdAt    DateTime  @default(now()) @map("created_at")

  @@unique([stockCode, date])
  @@index([stockCode])
  @@index([date])
  @@map("stock_price_history")
}

model StockSearchCache {
  id           String    @id @default(cuid())
  searchQuery  String    @unique @map("search_query")
  results      Json
  resultCount  Int       @map("result_count")
  expiredAt    DateTime  @map("expired_at")
  createdAt    DateTime  @default(now()) @map("created_at")

  @@index([searchQuery])
  @@index([expiredAt])
  @@map("stock_search_cache")
}

model AssetValueHistory {
  id                   String            @id @default(cuid())
  portfolioVersionId   String            @map("portfolio_version_id")
  totalValue           Decimal           @map("total_value") @db.Decimal(15, 4)
  calculationDate      DateTime          @default(now()) @map("calculation_date")
  holdingsCount        Int               @default(0) @map("holdings_count")

  // Relations
  portfolioVersion PortfolioVersion @relation(fields: [portfolioVersionId], references: [id], onDelete: Cascade)

  @@index([portfolioVersionId])
  @@index([calculationDate])
  @@map("asset_value_history")
}
```

## 3. 数据关系图

```mermaid
graph TD
    User[User表]
    PortfolioVersion[PortfolioVersion表]
    StockHolding[StockHolding表]
    StockPriceHistory[StockPriceHistory表]
    AssetValueHistory[AssetValueHistory表]
    StockSearchCache[StockSearchCache表]

    User ||--o{ PortfolioVersion : "用户拥有多个版本"
    User ||--o{ AssetValueHistory : "用户资产历史"
    PortfolioVersion ||--o{ StockHolding : "版本包含多个持仓"
    PortfolioVersion ||--o{ AssetValueHistory : "版本资产价值历史"
    StockHolding ||--o{ StockPriceHistory : "股票价格历史"
    StockSearchCache -.-> StockHolding : "搜索缓存"
```

## 4. 性能优化策略

### 4.1 索引优化
```sql
-- 组合索引优化查询性能
CREATE INDEX CONCURRENTLY idx_optimized_user_portfolio ON portfolio_versions(user_id, created_at DESC);
CREATE INDEX CONCURRENTLY idx_optimized_stock_holdings ON stock_holdings(portfolio_version_id, stock_code);
```

### 4.2 分区策略
对于大表使用分区：
```sql
-- 股票市场历史数据分区，按月份分区
CREATE TABLE stock_price_history_2024_01 PARTITION OF stock_price_history
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### 4.3 缓存策略
- 用户会话数据：15分钟缓存
- 股票价格数据：30分钟缓存
- 股票搜索数据：7天缓存
- 资产价值计算结果：1小时缓存

## 5. 数据完整性约束

### 5.1 业务规则约束
```sql
-- 确保用户数据隔离
ALTER TABLE portfolio_versions ADD CONSTRAINT check_user_isolation
    CHECK (user_id IN (SELECT id FROM users WHERE is_active = true));
```

### 5.2 数据一致性约束
```sql
-- 持仓数量必须为正数
ALTER TABLE stock_holdings ADD CONSTRAINT check_positive_quantity
    CHECK (quantity > 0);

-- 版本号必须为正整数
ALTER TABLE portfolio_versions ADD CONSTRAINT check_positive_version
    CHECK (version_number > 0);
```

## 6. 安全设计

### 6.1 数据加密
- 用户密码：bcrypt哈希加密
- 敏感字段：考虑列级加密
- 备份数据：传输加密

### 6.2 访问控制
- 基于用户ID的数据隔离
- 数据库连接权限分级
- API层鉴权限保护

### 6.3 审计日志
```sql
-- 用户操作审计表
CREATE TABLE audit_logs (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(36),
  action VARCHAR(50) NOT NULL,
  resource_type VARCHAR(50),
  resource_id VARCHAR(36),
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 7. 数据迁移策略

### 7.1 版本控制
```sql
-- 创建migration表
CREATE TABLE schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 7.2 备份恢复
- 每日数据库自动备份
- 变更前的快照保存
- 保留30天历史备份

## 8. 性能监控

### 8.1 查询性能监控
```sql
-- 创建查询性能分析表
CREATE TABLE query_performance_log (
  id SERIAL PRIMARY KEY,
  query_hash VARCHAR(64),
  execution_time_ms INTEGER,
  execution_time_min INTEGER,
  execution_time_max INTEGER,
  execution_count BIGINT,
  average_time_ms FLOAT,
  last_execution TIMESTAMP
);
```

### 8.2 索引使用监控
定期分析索引使用效率，优化慢查询。

## 9. 扩展性设计

### 9.1 多市场支持
预留字段支持不同股票市场：
- 地区标识 (region)
- 交易所标识 (exchange)
- 货币类型 (currency)

### 9.2 API限制设置
创建用户级别的使用限制表：
```sql
CREATE TABLE user_limits (
  user_id VARCHAR(36) PRIMARY KEY,
  max_portfolio_versions INTEGER DEFAULT 100,
  max_holdings_per_version INTEGER DEFAULT 50,
  max_api_calls_per_day INTEGER DEFAULT 1000,
  last_reset_date DATE
);
```

这个数据库设计文档提供了完整的数据库结构、性能优化策略、安全设计原则和扩展性考虑，为后续开发提供了坚实的基础。在具体实现时，可以根据实际业务需求进行调整和优化。`