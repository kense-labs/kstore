// Cron Pulse — 5-Field Cron Syntax Validator KAP v1 App for Kense OS Subsystem
// Actions: cron.validate
import std;
import os;
import json;

fn in_cron_range(val: i64, lo: i64, hi: i64) -> bool
    requires ordered_bounds: lo <= hi
    ensures exact_membership: result == (val >= lo && val <= hi)
{
    val >= lo && val <= hi
}

fn field_min(idx: i64) -> i64
    requires valid_idx: idx >= 0 && idx < 5
    ensures valid_lo: result == 0 || result == 1
{
    if idx == 2 || idx == 3 { 1 } else { 0 }
}

fn field_max(idx: i64) -> i64
    requires valid_idx: idx >= 0 && idx < 5
    ensures valid_hi: result >= 7 && result <= 59
{
    if idx == 0 { return 59; }
    if idx == 1 { return 23; }
    if idx == 2 { return 31; }
    if idx == 3 { return 12; }
    7
}

fn parse_uint(s: const u8[:], start: i64, end: i64) -> i64 {
    if start >= end || end - start > 3 { return -1; }
    var acc: i64 = 0;
    for i in start..end {
        if s[i] < '0' || s[i] > '9' { return -1; }
        acc = acc * 10 + (s[i] - '0');
    }
    acc
}

fn check_atom(s: const u8[:], start: i64, end: i64, lo: i64, hi: i64) -> bool {
    if start >= end { return false; }
    var slash: i64 = -1;
    for i in start..end {
        if s[i] == '/' {
            if slash >= 0 { return false; }
            slash = i;
        }
    }
    var base_end = end;
    if slash >= 0 {
        let step = parse_uint(s, slash + 1, end);
        if step <= 0 || step > hi { return false; }
        base_end = slash;
    }
    if base_end == start + 1 && s[start] == '*' { return true; }
    var dash: i64 = -1;
    for i in start..base_end {
        if s[i] == '-' {
            if dash >= 0 { return false; }
            dash = i;
        }
    }
    if dash >= 0 {
        let a = parse_uint(s, start, dash);
        let b = parse_uint(s, dash + 1, base_end);
        return a >= 0 && b >= 0 && a <= b && in_cron_range(a, lo, hi) && in_cron_range(b, lo, hi);
    }
    let v = parse_uint(s, start, base_end);
    v >= 0 && in_cron_range(v, lo, hi)
}

fn check_field(s: const u8[:], start: i64, end: i64, idx: i64) -> bool {
    if idx < 0 || idx >= 5 || start >= end { return false; }
    let lo = field_min(idx);
    let hi = field_max(idx);
    var pos = start;
    while pos < end {
        var comma = pos;
        while comma < end && s[comma] != ',' { comma += 1; }
        if !check_atom(s, pos, comma, lo, hi) { return false; }
        if comma == end { return true; }
        pos = comma + 1;
        if pos >= end { return false; }
    }
    false
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var expr: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "cron.validate" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "expr" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { expr.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || expr.len == 0 || expr.len > 128 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var fields: i64 = 0;
    var ok = true;
    var all_stars = true;
    var i: i64 = 0;
    while i < expr.len {
        while i < expr.len && expr[i] == ' ' { i += 1; }
        if i >= expr.len { break; }
        let start = i;
        while i < expr.len && expr[i] != ' ' { i += 1; }
        if fields < 5 {
            if !check_field(expr[..], start, i, fields) { ok = false; }
            if !(i == start + 1 && expr[start] == '*') { all_stars = false; }
        } else {
            ok = false;
        }
        fields += 1;
    }
    if fields != 5 { ok = false; all_stars = false; }
    out.append(str("{\"valid\":", if ok { "true" } else { "false" },
        ",\"fields\":", fields,
        ",\"isEveryMinute\":", if ok && all_stars { "true" } else { "false" }, "}"));
    true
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
        result.append("{\"id\":\"cron-pulse\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"cron.validate\"]}"); }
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
