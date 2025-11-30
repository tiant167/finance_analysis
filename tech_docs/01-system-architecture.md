# 股票投资组合管理系统 - 系统架构设计

## 1. 总体架构

### 1.1 架构概览
本系统采用现代化的全栈架构，基于 Vercel 平台构建，采用前后端分离的微服务架构模式。

```
┌─────────────────────────────────────────────────────────────┐
│                      前端层 (Frontend)                      │
├─────────────────────────────────────────────────────────────┤
│  Next.js 14 + TypeScript + Tailwind CSS + Shadcn/ui        │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │   Pages     │ │  Components  │ │   Services/API     │   │
│  │   Layer     │ │     Layer    │ │      Layer         │   │
│  └─────────────┘ └──────────────┘ └─────────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                    API 网关层 (API Gateway)                  │
├─────────────────────────────────────────────────────────────┤
│  Next.js API Routes                                       │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │   Auth      │ │  Portfolio   │ │    Stock Data      │   │
│  │  Routes     │ │ Management   │ │     Routes         │   │
│  └─────────────┘ └──────────────┘ └─────────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                  业务逻辑层 (Business Logic)                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │   User      │ │  Portfolio   │ │    Stock Price     │   │
│  │ Management  │ │  Management  │ │    Calculation     │   │
│  │   Service   │ │   Service    │ │     Service        │   │
│  └─────────────┘ └──────────────┘ └─────────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                   数据访问层 (Data Access)                   │
├─────────────────────────────────────────────────────────────┤
│  Prisma ORM + PostgreSQL (Vercel Postgres)                │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────────────┐   │
│  │   User      │ │ Portfolio    │ │   Stock Holding     │   │
│  │   Model     │ │  Version     │ │      Model          │   │
│  └─────────────┘ └──────────────┘ └─────────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                    外部服务集成 (External Services)         │
├─────────────────────────────────────────────────────────────┤
│  ‧ 股票数据API (新浪财经/腾讯证券)                         │
│  ‧ 用户文件存储服务                                        │
│  ‧ 日志和监控服务                                          │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 技术栈选择

#### 1.2.1 前端技术栈
- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS + Shadcn/ui
- **状态管理**: React Hooks + SWR
- **图表**: Recharts
- **HTTP客户端**: Axios (server components) + fetch API

#### 1.2.2 后端技术栈
- **运行环境**: Next.js API Routes (Serverless Functions)
- **ORM**: Prisma
- **数据库**: PostgreSQL (Vercel Postgres)
- **认证**: NextAuth.js
- **缓存**: SWR (客户端) + Redis (可选，高级特性)

#### 1.2.3 外部依赖
- **股票数据**: 新浪财经API、腾讯证券API
- **部署平台**: Vercel
- **监控**: Sentry (可选)

## 2. 模块架构

### 2.1 用户认证模块
```
┌─────────────────────────┐
│    User Auth Module     │
├─────────────────────────┤
│ 1. NextAuth.js Setup   │
│ 2. JWT Token Management│
│ 3. Session Management  │
│ 4. Register/Login API  │
│ 5. Middleware Guards   │
└─────────────────────────┘
```

### 2.2 投资组合管理模块
```
┌──────────────────────────────┐
│  Portfolio Management Module │
├──────────────────────────────┤
│ 1. Portfolio Version CRUD   │
│ 2. Stock Holding Management │
│ 3. Version History Tracking │
│ 4. Data Isolation Logic     │
└──────────────────────────────┘
```

### 2.3 股票数据模块
```
┌──────────────────────────────┐
│      Stock Data Module      │
├──────────────────────────────┤
│ 1. Stock Search & Discovery │
│ 2. Price Fetch & Cache      │
│ 3. Price History Management │
│ 4. Market Data Integration  │
│ 5. API Rate Limiting        │
└──────────────────────────────┘
```

### 2.4 数据分析模块
```
┌──────────────────────────────┐
│      Data Analysis Module   │
├──────────────────────────────┤
│ 1. Asset Value Calculation  │
│ 2. Trend Line Generation    │
│ 3. Chart Data Preparation   │
│ 4. Category Breakdown Logic │
│ 5. Time-based Filtering    │
└──────────────────────────────┘
```

### 2.5 Dashboard 可视化模块
```
┌──────────────────────────────┐
│     Dashboard Module       │
├──────────────────────────────┤
│ 1. Asset Trend Chart       │
│ 2. Category Pie Chart      │
│ 3. Stock Holdings Pie Chart│
│ 4. Time Range Selector     │
│ 5. Interactive Filtering   │
└──────────────────────────────┘
```

## 3. 数据流架构

### 3.1 认证数据流
```
User Login → NextAuth.js → JWT Token → Session Storage → Protected Routes
```

### 3.2 投资组合数据流
```
User Input → Frontend Validation → API Route → Business Logic → Database → Response → UI Update
```

### 3.3 股票数据获取流程
```
Frontend Request → API Handler → External Stock API → Cache Layer → Response Processing → Client Update
```

### 3.4 图表数据分析流程
```
Version Data → Stock Holdings → Price Calculation → Category Aggregation → Chart Data Format → Visualization
```

## 4. 安全架构

### 4.1 认证安全
- JWT Token with proper expiration
- Session management with refresh tokens
- CSRF protection via NextAuth.js
- Rate limiting on auth endpoints

### 4.2 数据安全
- User data isolation at database level
- SQL injection prevention via Prisma ORM
- Input validation and sanitization
- API authorization middleware

### 4.3 API 安全
- Request rate limiting
- CORS configuration
- API authentication requirements
- Data encryption in transit

## 5. 性能架构

### 5.1 缓存策略
```
客户端缓存: SWR with smart revalidation
服务端缓存: API response caching for stock data
数据库缓存: Query result optimization
```

### 5.2 优化策略
- 代码分割与懒加载
- 图片与资源优化
- 数据库查询优化
- CDN部署与边缘网络

## 6. 扩展性设计

### 6.1 水平扩展
- Serverless函数天然支持自动扩展
- 数据库连接池管理
- 静态资源CDN分发

### 6.2 垂直扩展
- 功能模块化设计
- API接口版本化
- 数据源可插拔架构

### 6.3 维护性
- 代码结构化组织
- TypeScript类型安全
- 自动化测试覆盖
- 文档化开发规范