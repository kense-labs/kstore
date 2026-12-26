// Dice Forge — Deterministic Seeded Tabletop Dice KAP v1 App for Kense OS Subsystem
// Actions: dice.roll
import std;
import os;
import json;

fn dice_params_valid(count: i64, sides: i64, modifier: i64) -> bool
    ensures valid_dice_domain: result == (count >= 1 && count <= 100 && sides >= 2 && sides <= 1000 && modifier >= -1000 && modifier <= 1000)
{
    count >= 1 && count <= 100 && sides >= 2 && sides <= 1000 && modifier >= -1000 && modifier <= 1000
}

fn min_roll_total(count: i64, modifier: i64) -> i64
    requires valid_min: count >= 1 && count <= 100 && modifier >= -1000 && modifier <= 1000
    ensures exact_min: result == count + modifier
{
    count + modifier
}

fn roll_face(raw: i64, sides: i64) -> i64
    requires valid_face_in: raw >= 0 && sides >= 2 && sides <= 1000
    ensures face_in_range: result >= 1 && result <= sides
{
    (raw % sides) + 1
}

// Deterministic LCG step (pure integer math, portable across KRun/KNix).
fn next_rng(state: i64) -> i64 {
    let masked = if state < 0 { -state } else { state };
    let next = (masked * 1103515245 + 12345) % 2147483647;
    if next < 0 { -next } else { next }
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var count: i64 = 0;
    var sides: i64 = 0;
    var modifier: i64 = 0;
    var seed: i64 = 0;
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "dice.roll" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "count" && (seen_in & 1) == 0 { count = json::read_int(r); seen_in |= 1; }
                else if field == "sides" && (seen_in & 2) == 0 { sides = json::read_int(r); seen_in |= 2; }
                else if field == "modifier" && (seen_in & 4) == 0 { modifier = json::read_int(r); seen_in |= 4; }
                else if field == "seed" && (seen_in & 8) == 0 { seed = json::read_int(r); seen_in |= 8; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || seen_in != 15 { return false; }
    if !dice_params_valid(count, sides, modifier) || seed < 0 || seed > 2147483646 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var state = seed;
    var total = modifier;
    for _ in 0..count {
        state = next_rng(state);
        total += roll_face(state, sides);
    }
    let lo = min_roll_total(count, modifier);
    let hi = count * sides + modifier;
    out.append(str("{\"total\":", total, ",\"minPossible\":", lo, ",\"maxPossible\":", hi, ",\"seedNext\":", state, "}"));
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
        result.append("{\"id\":\"dice-forge\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"dice.roll\"]}"); }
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
