// KAP Probe — Kense Application Protocol v1 Identity & Version Linter
// Actions: kap.check_id
import std;
import os;
import json;

fn is_valid_kap_id_len(len: i64) -> bool
    ensures id_len_bounds: result == (len >= 1 && len <= 24)
{
    len >= 1 && len <= 24
}

fn is_lower_alnum(c: u8) -> bool
    ensures exact_char: result == ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9'))
{
    (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')
}

fn check_kap_id(s: const u8[:]) -> bool {
    if !is_valid_kap_id_len(s.len) { return false; }
    if !is_lower_alnum(s[0]) { return false; }
    for i in 1..s.len {
        if !is_lower_alnum(s[i]) && s[i] != '-' { return false; }
    }
    true
}

fn parse_ver_seg(s: const u8[:], pos: i64&) -> bool {
    if pos >= s.len || s[pos] < '0' || s[pos] > '9' { return false; }
    if s[pos] == '0' && pos + 1 < s.len && s[pos + 1] >= '0' && s[pos + 1] <= '9' { return false; }
    var digits: i64 = 0;
    while pos < s.len && s[pos] >= '0' && s[pos] <= '9' {
        digits += 1;
        if digits > 9 { return false; }
        pos += 1;
    }
    digits >= 1
}

fn check_kap_version(s: const u8[:]) -> bool {
    var pos: i64 = 0;
    if !parse_ver_seg(s, pos) { return false; }
    if pos >= s.len || s[pos] != '.' { return false; }
    pos += 1;
    if !parse_ver_seg(s, pos) { return false; }
    if pos >= s.len || s[pos] != '.' { return false; }
    pos += 1;
    if !parse_ver_seg(s, pos) { return false; }
    pos == s.len
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var id_s: u8[>..] = [];
    var ver_s: u8[>..] = [];
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "kap.check_id" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "id" && (seen_in & 1) == 0 { id_s.append(json::read_string(r, scratch)); seen_in |= 1; }
                else if field == "version" && (seen_in & 2) == 0 { ver_s.append(json::read_string(r, scratch)); seen_in |= 2; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || seen_in != 3 || id_s.len > 64 || ver_s.len > 64 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    let id_ok = check_kap_id(id_s[..]);
    let ver_ok = check_kap_version(ver_s[..]);
    let comp = id_ok && ver_ok;
    out.append(str("{\"idValid\":", if id_ok { "true" } else { "false" },
        ",\"versionValid\":", if ver_ok { "true" } else { "false" },
        ",\"compliant\":", if comp { "true" } else { "false" }, "}"));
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
        result.append("{\"id\":\"kap-probe\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"kap.check_id\"]}"); }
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
