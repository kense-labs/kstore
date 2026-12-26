// KTrade — Kense OS KAP v1 Offline Financial Analytics & Dual-Host Plugin Engine (Pure-K 0.9.3)
// Actions: trade.quote, trade.ta, trade.backtest, trade.parse_trigger
// Backed by shared `kense-labs/ktrade-core` & `kense-labs/kense-plugin-protocol` (zero vendor/).
// Formally verified with `k verify src/main.k --solver builtin --stats`.

import std;
import os;
import json;
import ktrade_core;
import kense_plugin_protocol;
import .domain.analysis_summary;

const MAX_KAP_LINE_BYTES:  i64 = 1048576;
const MAX_SYM_INPUT_BYTES: i64 = 32;
const MAX_TF_INPUT_BYTES:  i64 = 16;
const MAX_SCRIPT_BYTES:    i64 = 4096;
const MAX_TRIGGER_BYTES:   i64 = 512;
const MAX_CARD_WIRE_LIMIT: i64 = 3584;

fn kap_req_seq_valid(req_id: i64, seq: i64) -> bool
    requires non_neg_seq: seq >= 0 && seq < 1000000000
    ensures exact_next: result == (req_id == seq + 1)
{
    return req_id == seq + 1;
}

fn kap_text_len_ok(len: i64, max_len: i64) -> bool
    requires positive_cap: max_len >= 1 && max_len <= MAX_KAP_LINE_BYTES
    ensures bounded: !result || (len >= 1 && len <= max_len)
    ensures complete: !(len >= 1 && len <= max_len) || result
{
    return len >= 1 && len <= max_len;
}

fn kap_card_wire_ok(len: i64) -> bool
    ensures bounded: !result || (len > 0 && len <= MAX_CARD_WIRE_LIMIT)
    ensures complete: !(len > 0 && len <= MAX_CARD_WIRE_LIMIT) || result
{
    return len > 0 && len <= MAX_CARD_WIRE_LIMIT;
}

fn kap_action_code(act: const u8[:]) -> i32
    ensures valid_range: result >= 0 && result <= 4
{
    if act == "trade.quote" { return 1; }
    if act == "trade.ta" { return 2; }
    if act == "trade.backtest" { return 3; }
    if act == "trade.parse_trigger" { return 4; }
    return 0;
}

fn format_slash_cmd_name(kind: i32) -> const u8[:] {
    if kind == kplugin::CMD_CHART { return "chart"; }
    if kind == kplugin::CMD_TA { return "ta"; }
    if kind == kplugin::CMD_QUOTE { return "quote"; }
    if kind == kplugin::CMD_BACKTEST { return "backtest"; }
    if kind == kplugin::CMD_ALERT { return "alert"; }
    if kind == kplugin::CMD_SCAN { return "scan"; }
    if kind == kplugin::CMD_ANALYZE { return "analyze"; }
    if kind == kplugin::CMD_HELP { return "help"; }
    return "";
}

fn exec_quote_or_ta(sym_raw: const u8[:], tf_raw: const u8[:], full_ta: bool, out: u8[>..]&) -> bool {
    var sym: u8[..32] = "BTCUSDT";
    if !kplugin::normalize_symbol(sym_raw, sym) { return false; }
    var tf: u8[..16] = "1h";
    kplugin::normalize_timeframe(tf_raw, tf);

    var bars: kt_model::OHLCV[>..] = [];
    kt_data::generate_fixture_bars(sym[..], tf[..], 240, bars);
    var pack = ktp_analysis::AnalysisFactPack { .. };
    if !ktp_analysis::compute_fact_pack(sym[..], tf[..], "DEMO FIXTURE", bars[..], pack) {
        return false;
    }

    var card = kplugin::PluginCardEnvelope { .. };
    ktp_analysis::build_ta_card(pack, if full_ta { "trade.ta" } else { "trade.quote" }, 0, card);
    var wire: u8[>..] = [];
    if !kplugin::encode_card_envelope(card, wire) || !kap_card_wire_ok(wire.len) {
        return false;
    }
    var dl: u8[>..] = [];
    kplugin::encode_trade_deeplink(card.recipe, dl);

    var ps: u8[>..] = []; kt_format::format_price(ps, pack.last_close, pack.decimals);
    var rs: u8[>..] = []; kt_format::format_fixed(rs, pack.rsi14, 1);
    var e20s: u8[>..] = []; kt_format::format_price(e20s, pack.ema20, pack.decimals);

    out.push('{');
    out.append("\"symbol\":"); json::format_string(out, pack.symbol[..]);
    out.append(",\"timeframe\":"); json::format_string(out, pack.timeframe[..]);
    out.append(",\"source\":"); json::format_string(out, pack.source_badge[..]);
    out.append(",\"price\":"); json::format_string(out, ps[..]);
    out.append(",\"rsi14\":"); json::format_string(out, rs[..]);
    out.append(",\"ema20\":"); json::format_string(out, e20s[..]);
    if full_ta {
        var e50s: u8[>..] = []; kt_format::format_price(e50s, pack.ema50, pack.decimals);
        var mhs: u8[>..] = []; kt_format::format_fixed(mhs, pack.macd_hist, 2);
        var atrs: u8[>..] = []; kt_format::format_price(atrs, pack.atr14, pack.decimals);
        var pocs: u8[>..] = []; kt_format::format_price(pocs, pack.vpvr_poc, pack.decimals);
        var narr: u8[>..] = []; ktp_analysis::build_ai_narrative(pack, narr);
        out.append(",\"ema50\":"); json::format_string(out, e50s[..]);
        out.append(",\"macdHist\":"); json::format_string(out, mhs[..]);
        out.append(",\"atr14\":"); json::format_string(out, atrs[..]);
        out.append(",\"vpvrPoc\":"); json::format_string(out, pocs[..]);
        out.append(",\"trend\":"); json::format_string(out, pack.trend_label[..]);
        out.append(",\"narrative\":"); json::format_string(out, narr[..]);
    } else {
        out.append(",\"trend\":"); json::format_string(out, pack.trend_label[..]);
    }
    out.append(",\"cardBytes\":"); format(out, wire.len);
    out.append(",\"deeplink\":"); json::format_string(out, dl[..]);
    out.push('}');
    return true;
}

fn exec_backtest(sym_raw: const u8[:], tf_raw: const u8[:], script: const u8[:], out: u8[>..]&) -> bool {
    var sym: u8[..32] = "BTCUSDT";
    if !kplugin::normalize_symbol(sym_raw, sym) { return false; }
    var tf: u8[..16] = "1h";
    kplugin::normalize_timeframe(tf_raw, tf);

    var bars: kt_model::OHLCV[>..] = [];
    kt_data::generate_fixture_bars(sym[..], tf[..], 260, bars);
    var arena = kt_model::IndicatorArena { .. };
    var inst = kt_model::IndicatorInstance { overlay: true, is_script: true, .. };
    var rep = kt_script::BacktestReport { .. };
    var ins: kt_script::PineInputSpec[8] = [kt_script::PineInputSpec { .. }; 8];
    var inc: i64 = 0;
    let diag = kt_script::run_pine_script_sandboxed(
        script, bars[..], kt_script::PineLimits { .. }, inst, arena, rep, ins, inc
    );

    var rec = kplugin::TradeRecipe { .. };
    rec.symbol = sym;
    rec.timeframe = tf;
    let _ = kplugin::recipe_add_indicator(rec, "ema");
    let _ = kplugin::recipe_add_indicator(rec, "rsi");
    var dl: u8[>..] = [];
    kplugin::encode_trade_deeplink(rec, dl);

    var pnl: u8[>..] = []; kt_format::format_fixed(pnl, rep.net_pnl_pct, 2);
    var wr: u8[>..] = []; kt_format::format_fixed(wr, rep.win_rate_pct, 2);
    var pf: u8[>..] = []; kt_format::format_fixed(pf, rep.profit_factor, 2);
    var dd: u8[>..] = []; kt_format::format_fixed(dd, rep.max_drawdown_pct, 2);

    out.push('{');
    out.append("\"symbol\":"); json::format_string(out, sym[..]);
    out.append(",\"timeframe\":"); json::format_string(out, tf[..]);
    out.append(",\"ok\":"); out.append(if diag.ok { "true" } else { "false" });
    out.append(",\"totalTrades\":"); format(out, rep.total_trades);
    out.append(",\"wins\":"); format(out, rep.wins);
    out.append(",\"netPnlPct\":"); json::format_string(out, pnl[..]);
    out.append(",\"winRatePct\":"); json::format_string(out, wr[..]);
    out.append(",\"profitFactor\":"); json::format_string(out, pf[..]);
    out.append(",\"maxDrawdownPct\":"); json::format_string(out, dd[..]);
    out.append(",\"errorLine\":"); format(out, if diag.ok { 0 } else { diag.line_num });
    out.append(",\"errorMsg\":"); json::format_string(out, if diag.ok { "" } else { diag.message[..] });
    out.append(",\"deeplink\":"); json::format_string(out, dl[..]);
    out.push('}');
    return true;
}

fn exec_parse_trigger(text: const u8[:], out: u8[>..]&) -> bool {
    var kind_s: const u8[:] = "none";
    var cmd_s: const u8[:] = "";
    var sym: u8[..32] = "";
    var tf: u8[..16] = "";
    var tag_cnt: i64 = 0;
    var primary: u8[..32] = "";
    var dl: u8[>..] = [];

    var rec = kplugin::TradeRecipe { .. };
    var cmd = kplugin::SlashTradeCmd { .. };
    var tags = kplugin::CashtagList { .. };

    if kplugin::decode_trade_deeplink(text, rec) {
        kind_s = "deeplink";
        sym = rec.symbol;
        tf = rec.timeframe;
        kplugin::encode_trade_deeplink(rec, dl);
    } else if kplugin::parse_slash_trade_cmd(text, cmd) {
        kind_s = "slash";
        cmd_s = format_slash_cmd_name(cmd.kind);
        sym = cmd.symbol;
        tf = cmd.timeframe;
        rec.symbol = sym;
        rec.timeframe = tf;
        let _ = kplugin::recipe_add_indicator(rec, "ema");
        let _ = kplugin::recipe_add_indicator(rec, "rsi");
        kplugin::encode_trade_deeplink(rec, dl);
    } else {
        tag_cnt = kplugin::extract_cashtags(text, tags);
        if tag_cnt > 0 {
            kind_s = "cashtag";
            primary = tags.symbols[0];
            sym = tags.symbols[0];
            kplugin::copy_trunc_str16(tf, "1h");
            rec.symbol = sym;
            rec.timeframe = tf;
            let _ = kplugin::recipe_add_indicator(rec, "ema");
            kplugin::encode_trade_deeplink(rec, dl);
        }
    }

    out.push('{');
    out.append("\"kind\":"); json::format_string(out, kind_s);
    out.append(",\"command\":"); json::format_string(out, cmd_s);
    out.append(",\"symbol\":"); json::format_string(out, sym[..]);
    out.append(",\"timeframe\":"); json::format_string(out, tf[..]);
    out.append(",\"cashtagCount\":"); format(out, tag_cnt);
    out.append(",\"primaryTag\":"); json::format_string(out, primary[..]);
    out.append(",\"deeplink\":"); json::format_string(out, dl[..]);
    out.push('}');
    return true;
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var act_s: u8[>..] = [];
    var sym_s: u8[>..] = [];
    var tf_s: u8[>..] = [];
    var scr_s: u8[>..] = [];
    var txt_s: u8[>..] = [];
    var seen = 0;
    var seen_in = 0;

    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            act_s.append(json::read_string(r, scratch));
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "symbol" && (seen_in & 1) == 0 {
                    sym_s.append(json::read_string(r, scratch)); seen_in |= 1;
                } else if field == "tf" && (seen_in & 2) == 0 {
                    tf_s.append(json::read_string(r, scratch)); seen_in |= 2;
                } else if field == "script" && (seen_in & 4) == 0 {
                    scr_s.append(json::read_string(r, scratch)); seen_in |= 4;
                } else if field == "text" && (seen_in & 8) == 0 {
                    txt_s.append(json::read_string(r, scratch)); seen_in |= 8;
                } else {
                    json::fail(r, "unexpected input field");
                }
            }
        } else {
            json::fail(r, "unexpected params member");
        }
    }
    if !json::finish(r) || seen != 3 { return false; }

    let acode = kap_action_code(act_s[..]);
    if acode == 1 || acode == 2 {
        if seen_in != 3 { return false; }
        if !kap_text_len_ok(sym_s.len, MAX_SYM_INPUT_BYTES) || !kap_text_len_ok(tf_s.len, MAX_TF_INPUT_BYTES) {
            return false;
        }
        var chk_sym: u8[..32] = "";
        if !kplugin::normalize_symbol(sym_s[..], chk_sym) { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        return exec_quote_or_ta(sym_s[..], tf_s[..], acode == 2, out);
    }
    if acode == 3 {
        if seen_in != 7 { return false; }
        if !kap_text_len_ok(sym_s.len, MAX_SYM_INPUT_BYTES) ||
           !kap_text_len_ok(tf_s.len, MAX_TF_INPUT_BYTES) ||
           !kap_text_len_ok(scr_s.len, MAX_SCRIPT_BYTES) {
            return false;
        }
        var chk_sym: u8[..32] = "";
        if !kplugin::normalize_symbol(sym_s[..], chk_sym) { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        return exec_backtest(sym_s[..], tf_s[..], scr_s[..], out);
    }
    if acode == 4 {
        if seen_in != 8 || !kap_text_len_ok(txt_s.len, MAX_TRIGGER_BYTES) { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        return exec_parse_trigger(txt_s[..], out);
    }
    return false;
}

fn handle(line: const u8[:], sequence: i64&, pending: u8[>..]&) -> i32 {
    if sequence < 0 || sequence >= 1000000000 { return -1; }
    var r = json::reader(line);
    var scratch: u8[>..] = [];
    var op: u8[>..] = [];
    var body: u8[>..] = [];
    var request: i64 = 0;
    var seen = 0;
    json::each_member(r) { key =>
        if key == "protocol" && (seen & 1) == 0 && json::read_string(r, scratch) == "kense-os.kap.v1" {
            seen |= 1;
        } else if key == "requestId" && (seen & 2) == 0 {
            request = json::read_int(r); seen |= 2;
        } else if key == "method" && (seen & 4) == 0 {
            op.append(json::read_string(r, scratch)); seen |= 4;
        } else if key == "params" && (seen & 8) == 0 && json::peek(r) == '{' {
            let start = r.pos;
            json::skip_value(r);
            body.append(line[start..r.pos]); seen |= 8;
        } else { json::fail(r, "invalid envelope"); }
    }
    if !json::finish(r) || seen != 15 || !kap_req_seq_valid(request, sequence) { return -1; }

    var result: u8[>..] = [];
    if op[..] == "kap.hello" && sequence == 0 {
        result.append("{\"id\":\"ktrade\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 {
        return -1;
    } else if op[..] == "kap.describe" {
        result.append("{\"actions\":[\"trade.quote\",\"trade.ta\",\"trade.backtest\",\"trade.parse_trigger\"]}");
    } else if op[..] == "kap.health" {
        result.append("{\"healthy\":true}");
    } else if op[..] == "kap.state" {
        result.append("{\"version\":1}");
    } else if op[..] == "kap.events" {
        result.append("{\"events\":[]}");
    } else if op[..] == "kap.shutdown" {
        result.append("{\"stopped\":true}");
    } else if op[..] == "kap.validate" {
        pending.clear();
        if dispatch(body[..], true, result) { pending.append(body[..]); }
    } else if op[..] == "kap.invoke" && pending.len > 0 && body[..] == pending[..] {
        let _ = dispatch(body[..], false, result);
    }
    if op[..] != "kap.validate" { pending.clear(); }
    sequence = request;

    var reply = str("{\"protocol\":\"kense-os.kap.v1\",\"requestId\":", request);
    if result.len > 0 {
        reply.append(",\"ok\":true,\"result\":");
        reply.append(result[..]);
    } else {
        reply.append(",\"ok\":false,\"error\":{\"code\":\"INVALID_INPUT\",\"retryable\":false}");
    }
    reply.append("}\n");
    write_stdout(reply[..]);
    flush_stdout();
    return if op[..] == "kap.shutdown" { 1 } else { 0 };
}

fn main() {
    var line: u8[>..] = [];
    var pending: u8[>..] = [];
    var sequence: i64 = 0;
    while read_line(line) {
        if line.len > MAX_KAP_LINE_BYTES { exit(2); }
        let status = handle(line[..], sequence, pending);
        if status < 0 { exit(2); }
        if status > 0 { return; }
        line.clear();
    }
    exit(2);
}
