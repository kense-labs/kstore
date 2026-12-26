# Cron Pulse (Agent Guide)

Always call `cron.validate` before registering a recurring job. Rejects out-of-range fields such as hour `25` or minute `60`.
