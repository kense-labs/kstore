// Ledger Math — Exact Integer-Cent Finance KAP v1 App for Kense OS Subsystem
// Actions: finance.compound, finance.split_even
import std;
import os;
import json;

fn compound_step(balance: i64, rate_bps: i64) -> i64
    requires safe_step: balance >= 0 && balance <= 100000000000 && rate_bps >= 0 && rate_bps <= 5000
    ensures monotonic: result >= balance
{
    balance + (balance * rate_bps + 5000) / 10000
}

fn split_base(total: i64, parts: i64) -> i64
    requires valid_split: total >= 0 && total <= 1000000000000 && parts >= 1 && parts <= 10000
    ensures non_negative: result >= 0
    ensures within_total: result <= total
{
    total / parts
}

fn split_rem(total: i64, parts: i64) -> i64
    requires valid_split: total >= 0 && total <= 1000000000000 && parts >= 1 && parts <= 10000
    ensures rem_bounds: result >= 0 && result < parts
    ensures rem_within_total: result <= total
{
    total % parts
}

fn first_share(base: i64, rem: i64) -> i64
    requires valid_share: base >= 0 && base <= 1000000000000 && rem >= 0
    ensures exact_increment: (rem == 0 && result == base) || (rem > 0 && result == base + 1)
{
    if rem > 0 { base + 1 } else { base }
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var principal: i64 = -1;
    var rate_bps: i64 = -1;
    var periods: i64 = -1;
    var total_cents: i64 = -1;
    var parts: i64 = -1;
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch)); seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "principalCents" && (seen_in & 1) == 0 { principal = json::read_int(r); seen_in |= 1; }
                else if field == "rateBps" && (seen_in & 2) == 0 { rate_bps = json::read_int(r); seen_in |= 2; }
                else if field == "periods" && (seen_in & 4) == 0 { periods = json::read_int(r); seen_in |= 4; }
                else if field == "totalCents" && (seen_in & 8) == 0 { total_cents = json::read_int(r); seen_in |= 8; }
                else if field == "parts" && (seen_in & 16) == 0 { parts = json::read_int(r); seen_in |= 16; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 { return false; }

    if action[..] == "finance.compound" {
        if seen_in != 7 { return false; }
        if principal < 0 || principal > 10000000000 || rate_bps < 0 || rate_bps > 5000 || periods < 0 || periods > 120 { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        var bal = principal;
        for _ in 0..periods {
            if bal > 100000000000 { return false; }
            bal = compound_step(bal, rate_bps);
        }
        let interest = bal - principal;
        out.append(str("{\"finalCents\":", bal, ",\"interestCents\":", interest, "}"));
        return true;
    }

    if action[..] == "finance.split_even" {
        if seen_in != 24 { return false; }
        if total_cents < 0 || total_cents > 1000000000000 || parts < 1 || parts > 10000 { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        let base = split_base(total_cents, parts);
        let rem = split_rem(total_cents, parts);
        let first = first_share(base, rem);
        out.append(str("{\"baseCents\":", base, ",\"remainderCents\":", rem, ",\"firstShareCents\":", first, "}"));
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
        result.append("{\"id\":\"ledger-math\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"finance.compound\",\"finance.split_even\"]}"); }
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
