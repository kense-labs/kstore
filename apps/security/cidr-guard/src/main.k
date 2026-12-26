// CIDR Guard — Offline IPv4 CIDR & RFC 1918 Policy KAP v1 App for Kense OS Subsystem
// Actions: net.ip_in_cidr
import std;
import os;
import json;

fn prefix_valid(bits: i64) -> bool
    ensures valid_ipv4_prefix: result == (bits >= 0 && bits <= 32)
{
    bits >= 0 && bits <= 32
}

fn octet_valid(v: i64) -> bool
    ensures byte_range: result == (v >= 0 && v <= 255)
{
    v >= 0 && v <= 255
}

fn parse_ipv4(s: const u8[:], start: i64, end: i64, out_ip: i64&) -> bool {
    var pos = start;
    var acc: i64 = 0;
    for part in 0..4 {
        if pos >= end || s[pos] < '0' || s[pos] > '9' { return false; }
        if s[pos] == '0' && pos + 1 < end && s[pos + 1] >= '0' && s[pos + 1] <= '9' { return false; }
        var oct: i64 = 0;
        var digits: i64 = 0;
        while pos < end && s[pos] >= '0' && s[pos] <= '9' {
            if digits >= 3 { return false; }
            oct = oct * 10 + (s[pos] - '0');
            digits += 1;
            pos += 1;
        }
        if !octet_valid(oct) { return false; }
        acc = (acc * 256) + oct;
        if part < 3 {
            if pos >= end || s[pos] != '.' { return false; }
            pos += 1;
        }
    }
    if pos != end { return false; }
    out_ip = acc;
    true
}

fn is_rfc1918_or_loopback(ip: i64) -> bool {
    let a = (ip / 16777216) % 256;
    let b = (ip / 65536) % 256;
    if a == 10 || a == 127 { return true; }
    if a == 172 && b >= 16 && b <= 31 { return true; }
    if a == 192 && b == 168 { return true; }
    false
}

fn same_prefix(ip: i64, net_ip: i64, bits: i64) -> bool {
    if bits == 0 { return true; }
    let shift = 32 - bits;
    var div: i64 = 1;
    for _ in 0..shift { div = div * 2; }
    (ip / div) == (net_ip / div)
}

fn dispatch(params: const u8[:], validate_only: bool, out: u8[>..]&) -> bool {
    var r = json::reader(params);
    var scratch: u8[>..] = [];
    var ip_s: u8[>..] = [];
    var cidr_s: u8[>..] = [];
    var seen = 0;
    var seen_in = 0;
    json::each_member(r) { key =>
        if key == "action" && (seen & 1) == 0 && json::read_string(r, scratch) == "net.ip_in_cidr" {
            seen |= 1;
        } else if key == "input" && (seen & 2) == 0 {
            seen |= 2;
            json::each_member(r) { field =>
                if field == "ip" && (seen_in & 1) == 0 { ip_s.append(json::read_string(r, scratch)); seen_in |= 1; }
                else if field == "cidr" && (seen_in & 2) == 0 { cidr_s.append(json::read_string(r, scratch)); seen_in |= 2; }
                else { json::fail(r, "unexpected field"); }
            }
        } else { json::fail(r, "unexpected member"); }
    }
    if !json::finish(r) || seen != 3 || seen_in != 3 || ip_s.len > 32 || cidr_s.len > 32 { return false; }
    if validate_only { out.append("{\"valid\":true}"); return true; }

    var ip: i64 = 0;
    var net_ip: i64 = 0;
    var slash: i64 = -1;
    for i in 0..cidr_s.len {
        if cidr_s[i] == '/' { slash = i; break; }
    }
    var ok = parse_ipv4(ip_s[..], 0, ip_s.len, ip) && slash > 0 && slash + 1 < cidr_s.len;
    var bits: i64 = -1;
    if ok {
        ok = parse_ipv4(cidr_s[..], 0, slash, net_ip);
        var acc: i64 = 0;
        var pos = slash + 1;
        if pos + 1 < cidr_s.len && cidr_s[pos] == '0' { ok = false; }
        while ok && pos < cidr_s.len {
            if cidr_s[pos] < '0' || cidr_s[pos] > '9' { ok = false; break; }
            acc = acc * 10 + (cidr_s[pos] - '0');
            if acc > 32 { ok = false; break; }
            pos += 1;
        }
        if ok && prefix_valid(acc) { bits = acc; } else { ok = false; }
    }
    let matched = ok && same_prefix(ip, net_ip, bits);
    let priv = ok && is_rfc1918_or_loopback(ip);
    out.append(str("{\"valid\":", if ok { "true" } else { "false" },
        ",\"matched\":", if matched { "true" } else { "false" },
        ",\"isPrivate\":", if priv { "true" } else { "false" }, "}"));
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
        result.append("{\"id\":\"cidr-guard\",\"version\":\"1.0.0\",\"session\":");
        result.append(body[..]); result.push('}');
    } else if sequence == 0 { return -1; }
    else if op[..] == "kap.describe" { result.append("{\"actions\":[\"net.ip_in_cidr\"]}"); }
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
