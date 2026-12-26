// SemVer Gate — SemVer 2.0.0 Compare & Bump KAP v1 App for Kense OS Subsystem
// Actions: semver.compare, semver.bump
import std;
import os;
import json;

struct SemVer {
    major: i64 = 0,
    minor: i64 = 0,
    patch: i64 = 0,
}

fn cmp_tri(a: i64, b: i64) -> i64
    ensures bounded_cmp: result >= -1 && result <= 1
    ensures exact_order: (a < b && result == -1) || (a > b && result == 1) || (a == b && result == 0)
{
    if a < b { return -1; }
    if a > b { return 1; }
    0
}

fn parse_seg(s: const u8[:], pos: i64&, out_val: i64&) -> bool {
    if pos >= s.len || s[pos] < '0' || s[pos] > '9' { return false; }
    if s[pos] == '0' && pos + 1 < s.len && s[pos + 1] >= '0' && s[pos + 1] <= '9' { return false; }
    var acc: i64 = 0;
    var digits: i64 = 0;
    while pos < s.len && s[pos] >= '0' && s[pos] <= '9' {
        if digits >= 9 { return false; }
        acc = acc * 10 + (s[pos] - '0');
        digits += 1;
        pos += 1;
    }
    out_val = acc;
    true
}

fn parse_semver(s: const u8[:], v: SemVer&) -> bool {
    var pos: i64 = 0;
    if !parse_seg(s, pos, v.major) { return false; }
    if pos >= s.len || s[pos] != '.' { return false; }
    pos += 1;
    if !parse_seg(s, pos, v.minor) { return false; }
    if pos >= s.len || s[pos] != '.' { return false; }
    pos += 1;
    if !parse_seg(s, pos, v.patch) { return false; }
    pos == s.len
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var left_s: u8[>..] = [];
    var right_s: u8[>..] = [];
    var ver_s: u8[>..] = [];
    var level_s: u8[>..] = [];
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch)); seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "left" && (seen_in & 1) == 0 { left_s.append(json::read_string(r, scratch)); seen_in |= 1; }
                else if field == "right" && (seen_in & 2) == 0 { right_s.append(json::read_string(r, scratch)); seen_in |= 2; }
                else if field == "version" && (seen_in & 4) == 0 { ver_s.append(json::read_string(r, scratch)); seen_in |= 4; }
                else if field == "level" && (seen_in & 8) == 0 { level_s.append(json::read_string(r, scratch)); seen_in |= 8; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 { return false; }

    if action[..] == "semver.compare" {
        if seen_in != 3 { return false; }
        var a = SemVer {};
        var b = SemVer {};
        if !parse_semver(left_s[..], a) || !parse_semver(right_s[..], b) { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        var ord = cmp_tri(a.major, b.major);
        if ord == 0 { ord = cmp_tri(a.minor, b.minor); }
        if ord == 0 { ord = cmp_tri(a.patch, b.patch); }
        let compat = a.major == b.major && (a.major > 0 || a.minor == b.minor);
        out.append(str("{\"order\":", ord, ",\"compatible\":", if compat { "true" } else { "false" }, "}"));
        return true;
    }

    if action[..] == "semver.bump" {
        if seen_in != 12 { return false; }
        var v = SemVer {};
        if !parse_semver(ver_s[..], v) { return false; }
        let is_maj = level_s[..] == "major";
        let is_min = level_s[..] == "minor";
        let is_pat = level_s[..] == "patch";
        if !is_maj && !is_min && !is_pat { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        if is_maj { v.major += 1; v.minor = 0; v.patch = 0; }
        else if is_min { v.minor += 1; v.patch = 0; }
        else { v.patch += 1; }
        out.append(str("{\"next\":\"", v.major, ".", v.minor, ".", v.patch, "\"}"));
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
        result.append("{\"id\":\"semver-gate\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"semver.compare\",\"semver.bump\"]}"); }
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
