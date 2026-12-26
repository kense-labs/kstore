// Prompt Lint — Prompt Template Variable & Token Budget KAP v1 App for Kense OS Subsystem
// Actions: prompt.budget
import std;
import os;
import json;
import text.unicode;

fn estimate_tokens(bytes_len: i64) -> i64
    requires valid_len: bytes_len >= 0 && bytes_len <= 1000000
    ensures non_negative: result >= 0
    ensures positive_if_nonempty: bytes_len == 0 || result >= 1
{
    if bytes_len == 0 { return 0; }
    (bytes_len + 3) / 4
}

fn remaining_budget(estimated: i64, max_tokens: i64) -> i64
    requires non_neg: estimated >= 0 && max_tokens >= 0
    ensures non_negative: result >= 0
    ensures zero_when_exceeded: estimated < max_tokens || result == 0
{
    if estimated >= max_tokens { 0 } else { max_tokens - estimated }
}

fn count_template_vars(s: const u8[:]) -> i64 {
    var count: i64 = 0;
    var i: i64 = 0;
    while i + 4 <= s.len {
        if s[i] == '{' && s[i + 1] == '{' {
            var j = i + 2;
            var name_len: i64 = 0;
            while j + 1 < s.len && !(s[j] == '}' && s[j + 1] == '}') {
                let c = s[j];
                let ok = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_';
                if !ok { name_len = -1; break; }
                name_len += 1;
                j += 1;
            }
            if name_len > 0 && j + 1 < s.len && s[j] == '}' && s[j + 1] == '}' {
                count += 1;
                i = j + 2;
                continue;
            }
        }
        i += 1;
    }
    count
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var text: u8[>..] = [];
    var max_tokens: i64 = -1;
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "prompt.budget" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "text" && (seen_in & 1) == 0 { text.append(json::read_string(r, scratch)); seen_in |= 1; }
                else if field == "maxTokens" && (seen_in & 2) == 0 { max_tokens = json::read_int(r); seen_in |= 2; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || seen_in != 3 { return false; }
    if !unicode::valid_utf8(text[..]) || text.len > 32768 || max_tokens < 1 || max_tokens > 1000000 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    let est = estimate_tokens(text.len);
    let rem = remaining_budget(est, max_tokens);
    let within = est <= max_tokens;
    let vars = count_template_vars(text[..]);
    out.append(str("{\"estimatedTokens\":", est,
        ",\"withinBudget\":", if within { "true" } else { "false" },
        ",\"remainingTokens\":", rem,
        ",\"variableCount\":", vars, "}"));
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
        result.append("{\"id\":\"prompt-lint\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"prompt.budget\"]}"); }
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
