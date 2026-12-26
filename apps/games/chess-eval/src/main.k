// Chess Eval — Tactical FEN Material Evaluator KAP v1 App for Kense OS Subsystem
// Actions: chess.material
import std;
import os;
import json;

fn piece_cp_value(ch: u8) -> i64
    ensures bounded_centipawns: result >= 0 && result <= 900
{
    if ch == 'P' || ch == 'p' { return 100; }
    if ch == 'N' || ch == 'n' { return 320; }
    if ch == 'B' || ch == 'b' { return 330; }
    if ch == 'R' || ch == 'r' { return 500; }
    if ch == 'Q' || ch == 'q' { return 900; }
    0
}

fn is_white_piece(ch: u8) -> bool {
    ch == 'P' || ch == 'N' || ch == 'B' || ch == 'R' || ch == 'Q' || ch == 'K'
}

fn is_black_piece(ch: u8) -> bool {
    ch == 'p' || ch == 'n' || ch == 'b' || ch == 'r' || ch == 'q' || ch == 'k'
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var fen: u8[>..] = [];
    var seen = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "chess.material" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            json::each_member(r) { field =>
                if field != "fen" || (seen & 2) != 0 { json::fail(r, "unexpected field"); }
                else { fen.append(json::read_string(r, scratch)); seen |= 2; }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || fen.len == 0 || fen.len > 128 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var white_score: i64 = 0;
    var black_score: i64 = 0;
    var ranks: i64 = 1;
    var files: i64 = 0;
    var wk: i64 = 0;
    var bk: i64 = 0;
    var ok = true;
    var i: i64 = 0;
    while i < fen.len && fen[i] != ' ' {
        let ch = fen[i];
        if ch == '/' {
            if files != 8 { ok = false; break; }
            ranks += 1;
            files = 0;
        } else if ch >= '1' && ch <= '8' {
            files += (ch - '0');
        } else if is_white_piece(ch) {
            files += 1;
            if ch == 'K' { wk += 1; } else { white_score += piece_cp_value(ch); }
        } else if is_black_piece(ch) {
            files += 1;
            if ch == 'k' { bk += 1; } else { black_score += piece_cp_value(ch); }
        } else {
            ok = false; break;
        }
        i += 1;
    }
    if ranks != 8 || files != 8 || wk != 1 || bk != 1 { ok = false; }

    var side: u8 = 'w';
    if ok && i + 1 < fen.len && fen[i] == ' ' {
        let s = fen[i + 1];
        if s == 'w' || s == 'b' { side = s; } else { ok = false; }
    }
    let bal = if ok { white_score - black_score } else { 0 };
    let ws = if ok { white_score } else { 0 };
    let bs = if ok { black_score } else { 0 };
    let side_str = if !ok { "invalid" } else if side == 'w' { "white" } else { "black" };
    out.append(str("{\"valid\":", if ok { "true" } else { "false" },
        ",\"whiteScore\":", ws, ",\"blackScore\":", bs,
        ",\"balance\":", bal, ",\"sideToMove\":\"", side_str, "\"}"));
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
        result.append("{\"id\":\"chess-eval\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"chess.material\"]}"); }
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
