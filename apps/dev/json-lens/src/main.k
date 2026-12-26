// JSON Lens — Strict RFC 8259 Validator KAP v1 App for Kense OS Subsystem
// Actions: json.validate
import std;
import os;
import json;

fn classify_json_lead(ch: u8) -> i64
    ensures known_kind_code: result >= 0 && result <= 6
{
    if ch == '{' { return 1; }
    if ch == '[' { return 2; }
    if ch == '"' { return 3; }
    if ch == 't' || ch == 'f' { return 4; }
    if ch == 'n' { return 5; }
    if ch == '-' || (ch >= '0' && ch <= '9') { return 6; }
    0
}

fn kind_name(code: i64) -> const u8[:] {
    if code == 1 { return "object"; }
    if code == 2 { return "array"; }
    if code == 3 { return "string"; }
    if code == 4 { return "boolean"; }
    if code == 5 { return "null"; }
    if code == 6 { return "number"; }
    "invalid"
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var payload: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "json.validate" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "payload" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { payload.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || payload.len > 16384 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var pr = json::reader(payload[..]);
    let lead = json::peek(pr);
    let code = classify_json_lead(lead);
    if code == 0 {
        out.append(str("{\"valid\":false,\"bytes\":", payload.len, ",\"rootKind\":\"invalid\"}"));
        return true;
    }
    json::skip_value(pr);
    let ok = json::finish(pr);
    let kind = if ok { kind_name(code) } else { "invalid" };
    out.append(str("{\"valid\":", if ok { "true" } else { "false" },
        ",\"bytes\":", payload.len, ",\"rootKind\":\"", kind, "\"}"));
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
        result.append("{\"id\":\"json-lens\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"json.validate\"]}"); }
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
