-- CreateEnum
CREATE TYPE "ExchangeMarket" AS ENUM ('SSE', 'SZSE', 'BSE', 'NYSE', 'NASDAQ', 'NYSEAM', 'OTCQX', 'OTCQB', 'PINK', 'HKEX');

-- CreateEnum
CREATE TYPE "StockCurrency" AS ENUM ('CNY', 'USD', 'HKD', 'EUR', 'JPY');

-- CreateTable
CREATE TABLE "stock_basic_info" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "market" "ExchangeMarket" NOT NULL DEFAULT 'SSE',
    "exchange" TEXT,
    "country" TEXT NOT NULL,
    "currency" "StockCurrency" NOT NULL DEFAULT 'CNY',
    "sector" TEXT,
    "industry" TEXT,
    "market_cap" BIGINT,
    "description" TEXT,
    "listed_date" TIMESTAMP(3),
    "delisted_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "website" TEXT,
    "logo" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_basic_info_pkey" PRIMARY KEY ("id")
);

-- DropIndex
DROP INDEX "stock_holdings_portfolio_version_id_stock_code_key";

-- AlterTable stock_holdings
ALTER TABLE "stock_holdings"
ADD COLUMN "market" "ExchangeMarket" NOT NULL DEFAULT 'SSE',
ADD COLUMN "country" TEXT NOT NULL DEFAULT 'CN';

-- AlterTable stock_search_cache
ALTER TABLE "stock_search_cache"
ADD COLUMN "market" "ExchangeMarket";

-- AlterTable stock_price_history
ALTER TABLE "stock_price_history"
ADD COLUMN "market" "ExchangeMarket" NOT NULL DEFAULT 'SSE',
ALTER COLUMN "currency" TYPE "StockCurrency" USING "currency"::"StockCurrency";

-- AlterTable asset_value_history
ALTER TABLE "asset_value_history"
ADD COLUMN "currency" "StockCurrency" NOT NULL DEFAULT 'CNY';

-- CreateIndex
CREATE UNIQUE INDEX "stock_basic_info_symbol_key" ON "stock_basic_info"("symbol");

-- CreateIndex for stock_basic_info
CREATE INDEX "stock_basic_info_symbol_idx" ON "stock_basic_info"("symbol");
CREATE INDEX "stock_basic_info_market_idx" ON "stock_basic_info"("market");
CREATE INDEX "stock_basic_info_sector_idx" ON "stock_basic_info"("sector");
CREATE INDEX "stock_basic_info_is_active_idx" ON "stock_basic_info"("is_active");

-- DropIndex old unique constraints
DROP INDEX "stock_price_history_stock_code_date_key";

-- New unique constraints
CREATE UNIQUE INDEX "stock_search_cache_search_query_market_key" ON "stock_search_cache"("search_query", "market");
CREATE UNIQUE INDEX "stock_holdings_portfolio_version_id_stock_code_market_key" ON "stock_holdings"("portfolio_version_id", "stock_code", "market");
CREATE UNIQUE INDEX "stock_price_history_stock_code_market_date_key" ON "stock_price_history"("stock_code", "market", "date");

-- CreateIndex for stock_holdings
CREATE INDEX "stock_holdings_market_idx" ON "stock_holdings"("market");
CREATE INDEX "stock_holdings_country_idx" ON "stock_holdings"("country");

-- CreateIndex for stock_price_history
CREATE INDEX "stock_price_history_market_idx" ON "stock_price_history"("market");

-- CreateIndex for stock_search_cache
CREATE INDEX "stock_search_cache_market_idx" ON "stock_search_cache"("market");