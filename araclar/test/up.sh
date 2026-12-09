#!/bin/sh
# Yerel Postgres ve API'yi (kapalıysa) açar
psql -h /tmp -p 54329 -U postgres -d t -Atc "select 1" >/dev/null 2>&1 || { /home/claude/dev/pgstart.sh >/dev/null 2>&1; sleep 2; }
pgrep -f "test/api.py" >/dev/null || (cd /home/claude/dev && nohup python3 test/api.py site 8787 > /tmp/api.log 2>&1 &)
sleep 1
