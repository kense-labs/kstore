// Text Craft — Canonical Pure-K Text Transform KAP v1 App for Kense OS Subsystem
// Actions: text.upper, text.slugify
import std;
import os;
import json;
import text.unicode;

fn to_lower_ascii(c: u8) -> u8
    ensures stays_lowercase_or_same: result <= 127 || c > 127
{
    if c >= 'A' && c <= 'Z' { c + 32 } else { c }
}

fn is_slug_alnum(c: u8) -> bool
    ensures exact_alnum: result == ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9'))
{
    (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var text: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch)); seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "text" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { text.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || !unicode::valid_utf8(text[..]) || unicode::rune_count(text[..]) > 512 { return false; }
    let is_upper = action[..] == "text.upper";
    let is_slug = action[..] == "text.slugify";
    if !is_upper && !is_slug { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    if is_upper {
        to_upper(text[..]);
        out.append("{\"text\":");
        json::format_string(out, text[..]);
        out.push('}');
        return true;
    }

    var slug: u8[>..] = [];
    var pending_dash = false;
    for raw in text {
        let c = to_lower_ascii(raw);
        if is_slug_alnum(c) {
            if pending_dash && slug.len > 0 { slug.push('-'); }
            slug.push(c);
            pending_dash = false;
        } else if slug.len > 0 {
            pending_dash = true;
        }
    }
    out.append("{\"slug\":");
    json::format_string(out, slug[..]);
    out.push('}');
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
        result.append("{\"id\":\"text-craft\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"text.upper\",\"text.slugify\"]}"); }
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
