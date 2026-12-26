// Stats Kit — Descriptive Statistics KAP v1 App for Kense OS Subsystem
// Actions: stats.summary
import std;
import os;
import json;

fn compute_range(min_v: i64, max_v: i64) -> i64
    requires ordered_extrema: min_v <= max_v && min_v >= -1000000000 && max_v <= 1000000000
    ensures non_negative: result >= 0
    ensures exact_span: result == max_v - min_v
{
    max_v - min_v
}

fn parse_series(s: const u8[:], nums: i64[>..]&) -> bool {
    if s.len == 0 || s.len > 4096 { return false; }
    var i: i64 = 0;
    while i < s.len {
        while i < s.len && s[i] == ' ' { i += 1; }
        if i >= s.len { return false; }
        var neg = false;
        if s[i] == '-' { neg = true; i += 1; }
        if i >= s.len || s[i] < '0' || s[i] > '9' { return false; }
        var acc: i64 = 0;
        var digits: i64 = 0;
        while i < s.len && s[i] >= '0' && s[i] <= '9' {
            if digits >= 9 { return false; }
            acc = acc * 10 + (s[i] - '0');
            digits += 1;
            i += 1;
        }
        nums.push(if neg { -acc } else { acc });
        while i < s.len && s[i] == ' ' { i += 1; }
        if i < s.len {
            if s[i] != ',' { return false; }
            i += 1;
            if i >= s.len { return false; }
        }
    }
    nums.len > 0 && nums.len <= 256
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var values: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "stats.summary" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "values" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { values.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 { return false; }
    var nums: i64[>..] = [];
    if !parse_series(values[..], nums) { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var sum: i64 = 0;
    var lo = nums[0];
    var hi = nums[0];
    for v in nums {
        sum += v;
        if v < lo { lo = v; }
        if v > hi { hi = v; }
    }
    if lo < -1000000000 || hi > 1000000000 { return false; }
    let span = compute_range(lo, hi);
    let mean = sum / nums.len;
    out.append(str("{\"count\":", nums.len, ",\"min\":", lo, ",\"max\":", hi, ",\"range\":", span, ",\"meanInt\":", mean, "}"));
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
        result.append("{\"id\":\"stats-kit\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"stats.summary\"]}"); }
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
