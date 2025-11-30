# 股票投资组合管理系统 - API 接口规范

## 1. API 设计原则

### 1.1 RESTful 设计规范
- 使用标准HTTP方法 (GET, POST, PUT, DELETE)
- 资源导向的URL设计
- 统一的HTTP状态码返回
- 遵循RFC 7231标准

### 1.2 安全设计原则
- 所有API端点需要JWT认证 (除注册端点)
- 输入严格验证和清洗
- 用户数据隔离在数据库层面
- 跨站点脚本(XSS)防护

### 1.3 版本控制
- API版本前缀: `/api/v1/`
- 向后兼容性保证
- 版本废弃通知机制

### 1.4 响应格式标准
```typescript
// 成功响应格式
interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
  timestamp: string;
  requestId?: string;
}

// 错误响应格式
interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
  requestId?: string;
}
```

## 2. 认证相关API

### 2.1 用户注册
```
POST /api/v1/auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "张三",
  "agreement": true
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "name": "张三",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  },
  "message": "注册成功"
}
```

**Error Responses:**
- `400 Bad Request`: 参数验证失败
- `409 Conflict`: 邮箱已存在
- `500 Internal Server Error`: 服务器错误

```json
{
  "success": false,
  "error": {
    "code": "EMAIL_EXISTS",
    "message": "该邮箱已被注册"
  }
}
```

### 2.2 用户登录
```
POST /api/v1/auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "name": "张三",
      "emailVerified": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2024-01-01T01:00:00Z"
  },
  "message": "登录成功"
}
```

### 2.3 刷新令牌
```
POST /api/v1/auth/refresh
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2024-01-01T01:00:00Z"
  }
}
```

### 2.4 登出
```
POST /api/v1/auth/logout
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "登出成功"
}
```

## 3. 投资组合管理API

### 3.1 获取投资组合版本列表
```
GET /api/v1/portfolio/versions?page=1&pageSize=10&sortBy=createdAt&sortOrder=desc
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (number, optional): 页码，默认1
- `pageSize` (number, optional): 每页数量，默认10
- `sortBy` (string, optional): 排序字段，默认`createdAt`
- `sortOrder` (string, optional): 排序方向，默认`desc`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "versions": [
      {
        "id": "version_123",
        "versionNumber": 1,
        "versionName": "2024年初持仓",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z",
        "holdingsCount": 5,
        "totalValue": 150000.00,
        "notes": "新年第一版"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 50,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

### 3.2 创建投资组合版本
```
POST /api/v1/portfolio/versions
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "versionName": "2024年1月持仓",
  "holdings": [
    {
      "stockCode": "000001",
      "stockName": "平安银行",
      "quantity": 1000,
      "category": "银行",
      "costBasis": 10.50
    },
    {
      "stockCode": "600036",
      "stockName": "招商银行",
      "quantity": 500,
      "category": "银行",
      "costBasis": 35.20
    }
  ],
  "notes": "银行股配置"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "version": {
      "id": "version_456",
      "versionNumber": 2,
      "versionName": "2024年1月持仓",
      "createdAt": "2024-01-15T00:00:00Z",
      "updatedAt": "2024-01-15T00:00:00Z",
      "holdingsCount": 2,
      "totalValue": 27508.00,
      "notes": "银行股配置"
    }
  }
}
```

### 3.3 获取特定版本详情
```
GET /api/v1/portfolio/versions/{versionId}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "version": {
      "id": "version_123",
      "versionNumber": 1,
      "versionName": "2024年初持仓",
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "notes": "新年第一版",
      "holdings": [
        {
          "id": "holding_789",
          "stockCode": "000001",
          "stockName": "平安银行",
          "quantity": 1000,
          "category": "银行",
          "currentPrice": 11.50,
          "marketValue": 11500.00,
          "costBasis": 10.50,
          "profit": 1000.00,
          "profitRate": 9.52
        }
      ],
      "summary": {
        "totalValue": 11500.00,
        "totalCost": 10500.00,
        "totalProfit": 1000.00,
        "profitRate": 9.52,
        "categoryBreakdown": {
          "银行": {
            "value": 11500.00,
            "percentage": 100.00,
            "count": 1
          }
        }
      }
    }
  }
}
```

### 3.4 更新投资组合版本
```
PUT /api/v1/portfolio/versions/{versionId}
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "versionName": "2024年1月持仓更新",
  "holdings": [
    {
      "stockCode": "000001",
      "stockName": "平安银行",
      "quantity": 1500,
      "category": "银行",
      "costBasis": 10.50
    }
  ],
  "notes": "加仓银行股"
}
```

### 3.5 删除投资组合版本
```
DELETE /api/v1/portfolio/versions/{versionId}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "版本删除成功"
}
```

## 4. 股票数据API

### 4.1 股票搜索
```
GET /api/v1/stocks/search?q=关键词&limit=10
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `q` (string, required): 搜索关键词
- `limit` (number, optional): 返回结果数量，最大50
- `exchange` (string, optional): 交易所筛选，如 "SSE", "SZSE"

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "stocks": [
      {
        "code": "000001",
        "name": "平安银行",
        "exchange": "SZSE",
        "sector": "银行",
        "currentPrice": 11.50,
        "change": 0.23,
        "changePercent": 2.04,
        "marketCap": 255800000000
      },
      {
        "code": "600036",
        "name": "招商银行",
        "exchange": "SSE",
        "sector": "银行",
        "currentPrice": 35.20,
        "change": -0.50,
        "changePercent": -1.40,
        "marketCap": 852000000000
      }
    ],
    "totalCount": 25
  }
}
```

### 4.2 获取股票当前价格
```
GET /api/v1/stocks/price/{stockCode}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "code": "000001",
    "name": "平安银行",
    "currentPrice": 11.50,
    "previousClose": 11.27,
    "open": 11.30,
    "high": 11.65,
    "low": 11.25,
    "volume": 125600000,
    "timestamp": "2024-01-15T15:00:00+08:00",
    "currency": "CNY",
    "market": "深交所"
  }
}
```

### 4.3 获取股票历史价格
```
GET /api/v1/stocks/history/{stockCode}?start=2024-01-01&end=2024-01-15&interval=daily
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `start` (string, required): 开始日期 (YYYY-MM-DD)
- `end` (string, required): 结束日期 (YYYY-MM-DD)
- `interval` (string, optional): 时间间隔，可选值 `daily`, `weekly`, `monthly`，默认 `daily`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "historical": [
      {
        "date": "2024-01-02",
        "open": 11.20,
        "high": 11.45,
        "low": 11.15,
        "close": 11.35,
        "volume": 102000000
      },
      {
        "date": "2024-01-03",
        "open": 11.30,
        "high": 11.50,
        "low": 11.20,
        "close": 11.40,
        "volume": 98000000
      }
    ],
    "stockCode": "000001",
    "name": "平安银行",
    "timeRange": "2024-01-01 - 2024-01-15",
    "totalTradingDays": 11
  }
}
```

## 5. 分析API

### 5.1 获取资产趋势
```
GET /api/v1/analysis/trend?timeRange=3m&interval=weekly
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `timeRange` (string, optional): 时间范围，可选值 `1m`, `3m`, `6m`, `1y`, `all`，默认 `all`
- `interval` (string, optional): 数据点间隔，可选值 `daily`, `weekly`, `monthly`，默认 `monthly`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "trend": [
      {
        "date": "2024-01-01",
        "totalValue": 125000.00,
        "totalCost": 120000.00,
        "profit": 5000.00,
        "profitRate": 4.17
      },
      {
        "date": "2024-02-01",
        "totalValue": 132000.00,
        "totalCost": 125000.00,
        "profit": 7000.00,
        "profitRate": 5.60
      }
    ],
    "summary": {
      "startValue": 125000.00,
      "endValue": 150000.00,
      "totalChange": 25000.00,
      "totalChangeRate": 20.00,
      "minValue": 122000.00,
      "maxValue": 158000.00
    },
    "timeRange": "2024-01-01 - 2024-04-01",
    "interval": "monthly",
    "dataPoints": 4
  }
}
```

### 5.2 获取类别分布
```
GET /api/v1/analysis/category-breakdown?versionId={versionId}
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `versionId` (string, optional): 版本ID，不传则使用最新版本

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "breakdown": [
      {
        "category": "银行",
        "value": 80000.00,
        "percentage": 53.33,
        "stockCount": 3,
        "holdings": [
          {
            "stockCode": "000001",
            "name": "平安银行",
            "value": 30000.00,
            "percentage": 20.00
          },
          {
            "stockCode": "600036",
            "name": "招商银行",
            "value": 50000.00,
            "percentage": 33.33
          }
        ]
      },
      {
        "category": "科技",
        "value": 70000.00,
        "percentage": 46.67,
        "stockCount": 2,
        "holdings": [
          {
            "stockCode": "000858",
            "name": "五粮液",
            "value": 45000.00,
            "percentage": 30.00
          }
        ]
      }
    ],
    "versionInfo": {
      "id": "version_123",
      "versionNumber": 1,
      "createdAt": "2024-01-01T00:00:00Z"
    },
    "totalValue": 150000.00
  }
}
```

### 5.3 获取股票分布
```
GET /api/v1/analysis/stock-breakdown?versionId={versionId}
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "breakdown": [
      {
        "position": 1,
        "stockCode": "600036",
        "name": "招商银行",
        "category": "银行",
        "quantity": 2000,
        "currentPrice": 40.00,
        "value": 80000.00,
        "percentage": 53.33,
        "costBasis": 38.00,
        "profit": 4000.00,
        "profitRate": 5.26
      },
      {
        "position": 2,
        "stockCode": "000858",
        "name": "五粮液",
        "category": "白酒",
        "quantity": 500,
        "currentPrice": 140.00,
        "value": 70000.00,
        "percentage": 46.67,
        "costBasis": 130.00,
        "profit": 5000.00,
        "profitRate": 7.69
      }
    ],
    "summary": {
      "totalStocks": 2,
      "totalValue": 150000.00,
      "totalCost": 141000.00,
      "totalProfit": 9000.00,
      "totalProfitRate": 6.38
    }
  }
}
```

## 6. 通用错误处理

### 6.1 标准错误码

| 错误码 | HTTP状态 | 说明 |
|--------|----------|------|
| `VALIDATION_ERROR` | 400 | 参数验证失败 |
| `UNAUTHORIZED` | 401 | 用户未认证 |
| `FORBIDDEN` | 403 | 用户无权限访问 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT` | 409 | 数据冲突 |
| `RATE_LIMITED` | 429 | 请求频率过高 |
| `SERVER_ERROR` | 500 | 服务器内部错误 |

### 6.2 错误响应示例
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "参数验证失败",
    "details": {
      "email": "邮箱格式不正确",
      "quantity": "必须为正数"
    }
  },
  "timestamp": "2024-01-15T10:30:00Z",
  "requestId": "req_123456"
}
```

## 7. 限流与性能

### 7.1 请求限流
- 认证用户: 1000次/小时
- 未认证用户: 100次/小时
- 股票数据获取: 500次/小时

### 7.2 超时设置
- 一般API: 30秒
- 复杂计算API: 60秒
- 批量数据API: 120秒

### 7.3 缓存策略
- 股票搜索数据: 30天
- 股票价格数据: 30分钟
- 用户会话数据: 15分钟

## 8. API测试

### 8.1 测试环境
```
测试端点: https://test-api-portfolio.vercel.app
```

### 8.2 测试用户
```json
{
  "email": "test@example.com",
  "password": "test123456"
}
```

### 8.3 Mock数据
为开发提供模拟数据接口，支持离线开发测试。

这个API规范文档提供了完整的接口定义、错误处理、性能优化和测试策略，为前后端开发提供了详细的参考标准。在实际开发中，可以根据具体需求进行调整和完善。`