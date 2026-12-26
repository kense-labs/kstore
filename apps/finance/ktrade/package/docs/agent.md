# KTrade Trading Analytics — AI Agent Guide

Use KTrade via **Kense Application Protocol v1 (`kense-os.kap.v1`)** over newline-delimited JSON without screen scraping.

## Actions

| Action | Kind | Required Input Fields | Purpose |
| :--- | :--- | :--- | :--- |
| `trade.quote` | `query` | `symbol`, `tf` | Normalized symbol/timeframe snapshot + `EMA20` / `RSI14` + `kense-trade://` deep link |
| `trade.ta` | `query` | `symbol`, `tf` | Full technical fact pack (`EMA20/50`, `RSI14`, `MACD`, `ATR14`, `VPVR POC`) + deterministic narrative |
| `trade.backtest` | `query` | `symbol`, `tf`, `script` | Sandboxed Pine Script backtest (`totalTrades`, `wins`, `netPnlPct`, `winRatePct`, `profitFactor`, `maxDrawdownPct`, `errorLine`) |
| `trade.parse_trigger` | `query` | `text` | Classify slash command, cashtag list (max 3), or `kense-trade://open?...` recipe |

## Guarantees & Limits

- All four KAP actions are **offline, pure-K, deterministic, and side-effect free** (`permissions: []`, `effects: []`).
- Every generated KChat card envelope is verified `<= 3584` wire bytes (`kplugin::MAX_CARD_WIRE_BYTES`).
- Pine Script execution enforces formally verified bounds (`kt_script::pine_budget_ok`, `pine_line_allowed`, `pine_plot_allowed`).
- For live KChat group delivery or KStudio recipe sharing, run the companion KBoot HTTP service (`service_main.k` on `:9010`) or `cli_main.k` (`ktrade-cli --confirm share`).
