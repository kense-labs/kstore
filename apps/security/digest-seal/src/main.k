// Digest Seal — SHA-256 Digest & Password Policy KAP v1 App for Kense OS Subsystem
// Actions: security.check_digest, security.password_score
import std;
import os;
import json;

fn clamp_score(raw: i64) -> i64
    ensures bounded_score: result >= 0 && result <= 100
    ensures strong_consistent: (result >= 70) == (raw >= 70)
{
    if raw < 0 { return 0; }
    if raw > 100 { return 100; }
    raw
}

fn is_lower_hex(c: u8) -> bool
    ensures exact_lower_hex: result == ((c >= '0' && c <= '9') || (c >= 'a' && c <= 'f'))
{
    (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f')
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var sha: u8[>..] = [];
    var pwd: u8[>..] = [];
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch)); seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "sha256" && (seen_in & 1) == 0 { sha.append(json::read_string(r, scratch)); seen_in |= 1; }
                else if field == "password" && (seen_in & 2) == 0 { pwd.append(json::read_string(r, scratch)); seen_in |= 2; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 { return false; }

    if action[..] == "security.check_digest" {
        if seen_in != 1 || sha.len > 128 { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        var lower_hex = sha.len > 0;
        for c in sha {
            if !is_lower_hex(c) { lower_hex = false; break; }
        }
        let valid = sha.len == 64 && lower_hex;
        out.append(str("{\"valid\":", if valid { "true" } else { "false" },
            ",\"length\":", sha.len,
            ",\"lowercaseHex\":", if lower_hex { "true" } else { "false" }, "}"));
        return true;
    }

    if action[..] == "security.password_score" {
        if seen_in != 2 || pwd.len > 128 { return false; }
        if validate_only { out.append("{\"valid\":true}"); return true; }
        var has_lo = false;
        var has_hi = false;
        var has_num = false;
        var has_sym = false;
        for c in pwd {
            if c >= 'a' && c <= 'z' { has_lo = true; }
            else if c >= 'A' && c <= 'Z' { has_hi = true; }
            else if c >= '0' && c <= '9' { has_num = true; }
            else if c > 32 && c < 127 { has_sym = true; }
        }
        var raw: i64 = 0;
        if pwd.len >= 8 { raw += 25; }
        if pwd.len >= 12 { raw += 15; }
        if pwd.len >= 16 { raw += 10; }
        if has_lo { raw += 10; }
        if has_hi { raw += 15; }
        if has_num { raw += 10; }
        if has_sym { raw += 15; }
        let score = clamp_score(raw);
        let strong = score >= 70;
        out.append(str("{\"score\":", score, ",\"strong\":", if strong { "true" } else { "false" }, ",\"length\":", pwd.len, "}"));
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
        result.append("{\"id\":\"digest-seal\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"security.check_digest\",\"security.password_score\"]}"); }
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
