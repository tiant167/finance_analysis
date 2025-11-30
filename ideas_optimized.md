# 股票持仓管理与分析系统 - AI友好需求文档

## 项目概述
构建一个基于Vercel的股票投资组合管理平台，支持用户注册登录、持仓记录、版本管理、以及数据可视化分析。

## 功能模块

### 1. 用户认证系统
**需求**: 支持用户注册、登录、登出
**技术实现**:
- NextAuth.js 处理会话管理
- JWT token 验证
- 数据隔离：每个用户只能访问自己的数据

### 2. 投资组合版本管理
**核心概念**: 用户创建不同时间点的持仓版本，用于跟踪资产变化

**功能需求**:
- 创建新版本（可自定义时间，默认当前时间）
- 编辑现有版本
- 删除版本
- 版本历史查看

**数据结构**:
```typescript
interface PortfolioVersion {
  id: string
  userId: string
  versionNumber: number
  createdAt: Date
  updatedAt: Date
  holdings: StockHolding[]
}

interface StockHolding {
  id: string
  stockCode: string
  quantity: number
  category: string
  portfolioVersionId: string
}
```

### 3. 股票录入功能
**需求**: 用户输入股票代码、数量、类别

**技术要求**:
- 股票搜索自动补全功能
- 输入验证：股票代码格式、数量为正数
- 类别自定义或预设选项

**搜索功能**:
- 集成股票数据API（如新浪财经、腾讯证券等免费API）
- 支持中英文搜索
- 显示股票代码、名称、当前价格

### 4. Dashboard 数据可视化

#### 4.1 资产趋势图
**需求**: 显示从最早版本到现在的资产价值变化

**技术实现**:
- 使用 Chart.js 或 Recharts
- X轴：时间（按创建版本的时间点）
- Y轴：总资产价值（人民币）
- 时间段筛选器：1个月、3个月、6个月、1年、全部

**数据获取逻辑**:
```sql
-- 伪代码逻辑
FOR each portfolioVersion BY createdAt ASC:
  totalValue = 0
  FOR each holding IN version:
    stockPrice = GET_PRICE(holding.stockCode, version.createdAt)
    totalValue += stockPrice * holding.quantity
  RETURN { date: version.createdAt, value: totalValue }
```

#### 4.2 类别占比饼图
**需求**: 显示最新版本中各股票类别的价值占比

**计算逻辑**:
```typescript
// 获取各类别总价值
const categoryValues = holdings.reduce((acc, holding) => {
  const currentPrice = getCurrentPrice(holding.stockCode)
  const value = currentPrice * holding.quantity
  acc[holding.category] = (acc[holding.category] || 0) + value
  return acc
}, {})
```

#### 4.3 股票占比饼图
**需求**: 显示最新版本中各股票的价值占比

## 技术栈选择

### 前端框架
- **Next.js 14** (App Router) - Vercel原生支持
- **TypeScript** - 类型安全
- **Tailwind CSS** - 快速样式开发
- **Shadcn/ui** - 精美组件库

### 状态管理
- **React Hook** - 本地状态
- **SWR** - 服务端数据缓存

### 数据库
- **Prisma** + **PostgreSQL** (Vercel Postgres)
- 或者 **MongoDB** (Vercel MongoDB)

### 认证
- **NextAuth.js** - 支持多种登录方式

### 数据可视化
- **Recharts** - React专用图表库
- 或者 **Chart.js** + **react-chartjs-2**

### 股票数据API
选择方案（按优先级）：
1. **新浪财经免费API** - 无需注册，但有频率限制
2. **腾讯证券API** - 稳定性较好
3. **雅虎财经API** - 国际股票支持好
4. **Alpha Vantage** - 免费版有额度限制

## 页面结构

### 布局组件
```
- Layout (根布局)
  - Header (导航栏)
  - Main Content
  - Footer
```

### 页面路由
```
/ (首页) - 登录/注册
/dashboard (仪表板)
/portfolio (投资组合管理)
  - /portfolio/create (创建新版本)
  - /portfolio/[versionId] (编辑版本)
/settings (用户设置)
```

### 组件结构
```
components/
  - auth/
    - LoginForm.tsx
    - RegisterForm.tsx
  - dashboard/
    - AssetTrendChart.tsx
    - CategoryPieChart.tsx
    - StockPieChart.tsx
    - TimeRangeSelector.tsx
  - portfolio/
    - StockSearch.tsx
    - HoldingInput.tsx
    - VersionList.tsx
    - VersionEditor.tsx
```

## 数据库Schema

```prisma
// PostgreSQL with Prisma
model User {
  id            String            @id @default(cuid())
  email         String            @unique
  name          String?
  password      String
  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt
  portfolioVersions PortfolioVersion[]
}

model PortfolioVersion {
  id            String      @id @default(cuid())
  userId        String
  versionNumber Int
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
  holdings      StockHolding[]
  user          User        @relation(fields: [userId], references: [id])
}

model StockHolding {
  id                  String      @id @default(cuid())
  stockCode           String
  quantity            Float
  category            String
  portfolioVersionId  String
  portfolioVersion    PortfolioVersion @relation(fields: [portfolioVersionId], references: [id])
}
```

## UI/UX 设计要求

### 视觉风格
- **明亮清晰**: 白色背景为主，高对比度文字
- **专业财务**: 使用数据表格、卡片布局
- **毛玻璃效果**: 关键区域使用 backdrop-blur
- **色彩方案**:
  - 主色: 蓝色 (#2563eb) - 专业可信
  - 辅助色: 绿色 (#16a34a) - 正向收益
  - 警示色: 红色 (#dc2626) - 负向收益
  - 中性色: 灰色系

### 交互设计
- **响应式**: 支持桌面端和移动端
- **加载状态**: 骨架屏占位符
- **错误处理**: 友好的错误提示
- **表单验证**: 实时验证反馈

### 关键组件样式
```
卡片容器: rounded-2xl, backdrop-blur, shadow-lg, border
图表容器: bg-white/80, p-6, rounded-xl
输入框: focus:ring-2, focus:ring-blue-500
按钮: hover:scale-105, transition-transform
```

## API 接口设计

### 认证相关
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/session
```

### 投资组合管理
```
GET    /api/portfolio/versions
POST   /api/portfolio/versions
PUT    /api/portfolio/versions/[id]
DELETE /api/portfolio/versions/[id]
GET    /api/portfolio/holdings/[versionId]
```

### 股票数据
```
GET /api/stocks/search?q=keyword
GET /api/stocks/price/[code]
GET /api/stocks/history/[code]?start=date&end=date
```

### 分析数据
```
GET /api/analysis/trend?timeRange=3m
GET /api/analysis/category-breakdown
GET /api/analysis/stock-breakdown
```

## 性能优化

### 前端优化
- **代码分割**: 按路由懒加载
- **图片优化**: 使用 Next.js Image 组件
- **缓存策略**: SWR 自动缓存管理
- **服务端渲染**: SSR/SSG 结合使用

### 数据优化
- **API 缓存**: 股票数据缓存30分钟
- **分页加载**: 版本历史分页
- **数据压缩**: 启用 gzip 压缩

### 开发规范
- **TypeScript 严格模式**: 确保类型安全
- **ESLint + Prettier**: 代码规范
- **测试覆盖**: 关键功能编写测试
- **错误监控**: 集成 Sentry 监控

## 部署配置

### Vercel 配置
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "regions": ["hkg1"]
}
```

### 环境变量
```
DATABASE_URL=
NEXTAUTH_URL=
NEXTAUTH_SECRET=
STOCK_API_KEY=
STOCK_API_URL=
```

## 关键依赖版本
```json
{
  "next": "^14.0.0",
  "react": "^18.2.0",
  "typescript": "^5.0.0",
  "@prisma/client": "^5.0.0",
  "next-auth": "^4.24.0",
  "recharts": "^2.8.0",
  "swr": "^2.2.0",
  "tailwindcss": "^3.3.0"
}
```

---

## 开发优先级建议

### 第一阶段（核心功能）
1. 用户认证系统
2. 基础布局UI
3. 版本管理CRUD
4. 股票录入功能

### 第二阶段（数据展示）
5. Dashboard页面
6. 资产趋势图
7. 饼图分析

### 第三阶段（优化提升）
8. 股票搜索功能
9. 时间段筛选
10. 响应式设计
11. 性能优化

这个版本更加结构化、技术细节更清晰，便于 AI 理解和实现各个模块。您觉得需要调整哪些方面吗？