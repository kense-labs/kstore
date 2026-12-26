// Brief Kit — AI-Native Office KAP v1 App for Kense OS Subsystem
// Actions: office.word_stats, office.extract_actions
import std;
import os;
import json;
import text.unicode;

fn estimate_read_minutes(words: i64) -> i64
    requires non_neg_words: words >= 0 && words <= 1000000
    ensures non_negative: result >= 0
    ensures positive_if_nonempty: words == 0 || result >= 1
{
    if words == 0 { return 0; }
    let mins = (words + 199) / 200;
    if mins < 1 { 1 } else { mins }
}

fn starts_action_line(s: const u8[:], start: i64, end: i64) -> i64 {
    var i = start;
    while i < end && (s[i] == ' ' || s[i] == '\t') { i += 1; }
    if i + 6 <= end && s[i] == '-' && s[i + 1] == ' ' && s[i + 2] == '[' && s[i + 3] == ' ' && s[i + 4] == ']' && s[i + 5] == ' ' {
        return i + 6;
    }
    if i + 5 <= end && s[i] == 'T' && s[i + 1] == 'O' && s[i + 2] == 'D' && s[i + 3] == 'O' && s[i + 4] == ':' {
        var j = i + 5;
        while j < end && s[j] == ' ' { j += 1; }
        return j;
    }
    -1
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var action: u8[>..] = [];
    var text: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 {
            action.append(json::read_string(r, scratch));
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "text" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { text.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || !unicode::valid_utf8(text[..]) || text.len > 16384 { return false; }
    let is_stats = action[..] == "office.word_stats";
    let is_actions = action[..] == "office.extract_actions";
    if !is_stats && !is_actions { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    if is_stats {
        let chars = unicode::rune_count(text[..]);
        var words: i64 = 0;
        var lines: i64 = if text.len == 0 { 0 } else { 1 };
        var in_word = false;
        for b in text {
            if b == '\n' { lines += 1; }
            if is_space(b) {
                in_word = false;
            } else if !in_word {
                words += 1;
                in_word = true;
            }
        }
        let mins = estimate_read_minutes(words);
        out.append(str("{\"chars\":", chars, ",\"words\":", words, ",\"lines\":", lines, ",\"readMinutes\":", mins, "}"));
        return true;
    }

    var count: i64 = 0;
    var items: u8[>..] = [];
    var pos: i64 = 0;
    while pos < text.len {
        var nl = pos;
        while nl < text.len && text[nl] != '\n' { nl += 1; }
        var line_end = nl;
        if line_end > pos && text[line_end - 1] == '\r' { line_end -= 1; }
        let body_start = starts_action_line(text[..], pos, line_end);
        if body_start >= 0 && body_start < line_end {
            if count > 0 { items.push('\n'); }
            items.append(text[body_start..line_end]);
            count += 1;
        }
        pos = nl + 1;
    }
    out.append(str("{\"count\":", count, ",\"items\":"));
    json::format_string(out, items[..]);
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
        result.append("{\"id\":\"brief-kit\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"office.word_stats\",\"office.extract_actions\"]}"); }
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
