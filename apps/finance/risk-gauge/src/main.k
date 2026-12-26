// Risk Gauge — Quant Drawdown & Kelly Sizing KAP v1 App for Kense OS Subsystem
// Actions: risk.drawdown_bps, risk.kelly_bps
import std;
import os;
import json;

fn clamp_bps(v: i64) -> i64
    ensures in_bps_range: result >= 0 && result <= 10000
    ensures half_in_range: (result / 2) >= 0 && (result / 2) <= 5000
{
    if v < 0 { return 0; }
    if v > 10000 { return 10000; }
    v
}

fn compute_drawdown_bps(peak: i64, trough: i64) -> i64
    requires valid_levels: peak >= 1 && peak <= 100000000000 && trough >= 0 && trough <= peak
    ensures bounded_dd: result >= 0 && result <= 10000
{
    clamp_bps(((peak - trough) * 10000) / peak)
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var peak: i64 = -1;
    var trough: i64 = -1;
    var win_prob: i64 = -1;
    var payoff: i64 = -1;
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch)); seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "peakCents" && (seen_in & 1) == 0 { peak = json::read_int(r); seen_in |= 1; }
                else if field == "troughCents" && (seen_in & 2) == 0 { trough = json::read_int(r); seen_in |= 2; }
                else if field == "winProbBps" && (seen_in & 4) == 0 { win_prob = json::read_int(r); seen_in |= 4; }
                else if field == "payoffBps" && (seen_in & 8) == 0 { payoff = json::read_int(r); seen_in |= 8; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 { return false; }

    if action[..] == "risk.drawdown_bps" {
        if seen_in != 3 { return false; }
        if peak < 1 || peak > 100000000000 || trough < 0 || trough > peak { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        let dd = compute_drawdown_bps(peak, trough);
        let breach = dd >= 1000;
        out.append(str("{\"drawdownBps\":", dd, ",\"breachLimit\":", if breach { "true" } else { "false" }, "}"));
        return true;
    }

    if action[..] == "risk.kelly_bps" {
        if seen_in != 12 { return false; }
        if win_prob < 0 || win_prob > 10000 || payoff < 1 || payoff > 100000 { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        // Kelly f* = p - (1 - p) / b, in bps: win_prob - ((10000 - win_prob) * 10000) / payoff
        let loss_prob = 10000 - win_prob;
        let raw = win_prob - (loss_prob * 10000) / payoff;
        let kelly = clamp_bps(raw);
        let half = kelly / 2;
        out.append(str("{\"kellyBps\":", kelly, ",\"halfKellyBps\":", half, "}"));
        return true;
    }
    false
}

fn handle(line: const u8[:], sequence: i64&, pending: u8[>..]&) -> i32 {
    var r = json::reader(line);
    var scratch: u8[>..] = [];
    var op: u8[>..] = [];
    var body: u8[>..] = [];
    var request = 0;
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
    if !json::finish(r) || seen != 15 || request != sequence + 1 { return -1; }
    var result: u8[>..] = [];
    if op[..] == "kap.hello" && sequence == 0 {
        result.append("{\"id\":\"risk-gauge\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"risk.drawdown_bps\",\"risk.kelly_bps\"]}"); }
    else if op[..] == "kap.health" { result.append("{\"healthy\":true}"); }
    else if op[..] == "kap.state" { result.append("{\"version\":1}"); }
    else if op[..] == "kap.events" { result.append("{\"events\":[]}"); }
    else if op[..] == "kap.shutdown" { result.append("{\"stopped\":true}"); }
    else if op[..] == "kap.validate" {
        pending.clear();
        if dispatch(body[..], true, result) { pending.append(body[..]); }
    } else if op[..] == "kap.invoke" && pending.len > 0 && body[..] == pending[..] {
        let _ = dispatch(body[..], false, result);
    }
    if op[..] != "kap.validate" { pending.clear(); }
    sequence = request;
    var reply = str("{\"protocol\":\"kense-os.kap.v1\",\"requestId\":", request);
    if result.len > 0 {
        reply.append(",\"ok\":true,\"result\":"); reply.append(result[..]);
    } else {
        reply.append(",\"ok\":false,\"error\":{\"code\":\"INVALID_INPUT\",\"retryable\":false}");
    }
    reply.append("}\n");
    write_stdout(reply[..]);
    flush_stdout();
    if op[..] == "kap.shutdown" { 1 } else { 0 }
}

fn main() {
    var line: u8[>..] = [];
    var pending: u8[>..] = [];
    var sequence = 0;
    while read_line(line) {
        if line.len > 1048576 { exit(2); }
        let status = handle(line[..], sequence, pending);
        if status < 0 { exit(2); }
        if status > 0 { return; }
        line.clear();
    }
    exit(2);
}
