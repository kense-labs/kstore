# KTrade Trading Analytics — User Guide

KTrade is a **100% Pure-K** quantitative trading analytics plugin built on `kense-labs/ktrade-core` and `kense-labs/kense-plugin-protocol`, shared across **Kense OS (KAP v1)**, **KChat**, and **KStudio**.

## Capabilities

1. **Deterministic Quote (`trade.quote`)**: Computes normalized OHLCV quote, `EMA(20)`, `RSI(14)`, trend classification, `<= 3584B` KChat card envelope byte check, and a `kense-trade://open?...` deep link.
2. **Multi-Indicator Technical Analysis (`trade.ta`)**: Evaluates `EMA(20/50)`, `RSI(14)`, `MACD`, `ATR(14)`, `VPVR` Point of Control, and a zero-hallucination deterministic summary.
3. **Sandboxed Pine Backtesting (`trade.backtest`)**: Executes Pine Script strategies under formally verified `PineLimits` budgets (`max_lines <= 512`, `max_bars <= 2000`, `max_plots <= 16`) and reports PnL %, win rate, profit factor, max drawdown, or exact diagnostic line numbers.
4. **Cross-Host Trigger & Deep-Link Parser (`trade.parse_trigger`)**: Parses KChat slash commands (`/chart`, `/ta`, `/quote`, `/backtest`, `/alert`), cashtags (up to 3 per message), and `kense-trade://open?...` URLs shared between KChat and KStudio.

## Running in KChat & KStudio

- **Offline KAP v1 binary**: Built from `src/main.k` (strictly offline, zero network permissions).
- **Live Plugin Microservice (`:9010`)**: Build `service_main.k` to connect KChat's async `kchat-plugin-broker` (`:9005`) and KStudio's `Share Card to KChat` workflow.
- **CLI**: Build `cli_main.k` for `ktrade-cli schema | quote | ta | backtest | share`.

## Safety Boundary

Read-only analytics only. KTrade never custodies exchange API keys or places unattended live orders.
