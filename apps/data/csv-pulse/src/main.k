// CSV Pulse — Offline CSV Structure Profiler KAP v1 App for Kense OS Subsystem
// Actions: csv.profile
import std;
import os;
import json;

fn compute_data_rows(total_rows: i64) -> i64
    requires non_neg: total_rows >= 0
    ensures non_negative: result >= 0
    ensures header_subtracted: total_rows == 0 || result == total_rows - 1
{
    if total_rows == 0 { 0 } else { total_rows - 1 }
}

fn count_columns(s: const u8[:], start: i64, end: i64) -> i64 {
    if start >= end { return 0; }
    var cols: i64 = 1;
    for i in start..end {
        if s[i] == ',' { cols += 1; }
    }
    cols
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var csv: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "csv.profile" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "csv" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { csv.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || csv.len > 32768 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var rows: i64 = 0;
    var cols: i64 = 0;
    var rectangular = true;
    var pos: i64 = 0;
    while pos < csv.len {
        var nl = pos;
        while nl < csv.len && csv[nl] != '\n' { nl += 1; }
        var line_end = nl;
        if line_end > pos && csv[line_end - 1] == '\r' { line_end -= 1; }
        if line_end > pos {
            let c = count_columns(csv[..], pos, line_end);
            if rows == 0 { cols = c; }
            else if c != cols { rectangular = false; }
            rows += 1;
        }
        pos = nl + 1;
    }
    let data_rows = compute_data_rows(rows);
    out.append(str("{\"rows\":", rows, ",\"columns\":", cols,
        ",\"dataRows\":", data_rows,
        ",\"rectangular\":", if rectangular { "true" } else { "false" }, "}"));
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
        result.append("{\"id\":\"csv-pulse\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"csv.profile\"]}"); }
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
