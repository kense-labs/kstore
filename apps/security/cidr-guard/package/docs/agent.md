# CIDR Guard (Agent Guide)

Call `net.ip_in_cidr` before applying firewall or KFiK allowlist rules. Rejects malformed octets, leading zeros, and prefix lengths outside 0..32.
